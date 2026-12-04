export default (App) => {
  App.start_openai = () => {
    let key = process.env.OPENAI_API_KEY

    if (!key) {
      return
    }

    App.openai_client = new App.i.openai({
      apiKey: key,
    })

    App.openai_started = true
    App.log(`OpenAI started`)
  }

  App.start_google = () => {
    let key = process.env.GOOGLE_API_KEY

    if (!key) {
      return
    }

    App.google_client = new App.i.openai({
      apiKey: key,
      baseURL: `https://generativelanguage.googleapis.com/v1beta/openai/`,
    })

    App.google_started = true
    App.log(`Google started`)
  }

  App.start_openrouter = () => {
    let key = process.env.OPENROUTER_API_KEY

    if (!key) {
      return
    }

    App.openrouter_client = new App.i.openai({
      apiKey: key,
      baseURL: `https://openrouter.ai/api/v1`,
    })

    App.openrouter_started = true
    App.log(`OpenRouter started`)
  }

  App.is_gpt = () => {
    let model = App.config.model
    return model.startsWith(`openai:`) || model.startsWith(`gpt-`) || model.startsWith(`chatgpt-`) || /^o\d/.test(model)
  }

  App.is_gemini = () => {
    let model = App.config.model
    return model.startsWith(`gemini-`)
  }

  App.is_openrouter = () => {
    let model = App.config.model
    return model.startsWith(`openrouter:`) || ((model.indexOf(`/`) > 0) && !App.is_path(model))
  }

  App.get_client = async (channel) => {
    if (App.is_openrouter()) {
      if (!App.openrouter_started) {
        App.irc_respond(channel, `OpenRouter API Key is missing.`)
        return [undefined, `none`]
      }

      return [App.openrouter_client, `openrouter`]
    }
    else if (App.is_gpt()) {
      if (!App.openai_started) {
        App.irc_respond(channel, `OpenAI API Key is missing.`)
        return [undefined, `none`]
      }

      return [App.openai_client, `gpt`]
    }
    else if (App.is_gemini()) {
      if (!App.google_started) {
        App.irc_respond(channel, `Google API Key is missing.`)
        return [undefined, `none`]
      }

      return [App.google_client, `gemini`]
    }

    if (!App.is_path(App.config.model)) {
      App.irc_respond(channel, `Unknown model: ${App.config.model}`)
      return [undefined, `none`]
    }

    if (App.llama && App.llama_model && (App.loaded_model === App.config.model)) {
      return [App.llama_model, `local`]
    }

    if (!App.i.get_llama) {
      App.irc_respond(channel, `Llama is not supported. Install the optional dependencies.`)
      return [undefined, `none`]
    }

    if (!App.llama) {
      App.llama = await App.i.get_llama()
    }

    if (App.llama_model) {
      await App.llama_model.dispose()
      App.llama_model = undefined
    }

    App.llama_model = await App.llama.loadModel({
      modelPath: App.config.model,
    })

    App.loaded_model = App.config.model
    App.log(`Llama model loaded: ${App.config.model}`)
    return [App.llama_model, `local`]
  }

  // Convert OpenAI-style messages (excluding system and final user prompt) into node-llama-cpp history
  App.build_llama_history = (messages) => {
    let history = []
    let prior = messages.slice(0, -1)

    for (let item of prior) {
      if (item.role === `user`) {
        history.push({type: `user`, text: item.content})
      }
      else if (item.role === `assistant`) {
        history.push({type: `model`, response: [item.content]})
      }
    }

    return history
  }

  App.ask_ai = async (messages, channel, callback) => {
    if (App.check_working()) {
      return
    }

    let model = App.config.model

    if (App.debug) {
      App.log(`Text Gen: ${model}`)
    }

    App.working = true
    let text

    try {
      let [client, type] = await App.get_client(channel)

      if (!client) {
        return
      }

      if (type === `local`) {
        let context = await client.createContext()
        let session

        try {
          let seq = context.getSequence()
          let sysprompt = App.get_sysprompt(messages)

          session = new App.i.LlamaChatSession({
            contextSequence: seq,
            systemPrompt: sysprompt,
          })

          let history = App.build_llama_history(messages)

          if (history.length) {
            session.setChatHistory(history)
          }

          let prompt = messages.at(-1).content

          text = await session.prompt(prompt, {
            maxTokens: App.config.max_tokens,
          })
        }
        finally {
          if (session && session.dispose) {
            session.dispose()
          }

          await context.dispose()
        }
      }
      else {
        let req_model = model

        if ((type === `openrouter`) && req_model.startsWith(`openrouter:`)) {
          req_model = req_model.substring(11)
        }
        else if ((type === `gpt`) && req_model.startsWith(`openai:`)) {
          req_model = req_model.substring(7)
        }

        let ans = await client.chat.completions.create({
          model: req_model,
          max_completion_tokens: App.config.max_tokens,
          messages,
        })

        let content = ans?.choices?.[0]?.message?.content

        if (content) {
          text = content.trim()
        }
      }
    }
    catch (err) {
      App.log(err, `error`)
    }
    finally {
      // Clear working flag before invoking callback so chained prompts (e.g. think summary) are not dropped
      App.working = false
    }

    if (text) {
      callback(text)
    }
  }

  App.make_image = async (prompt, channel, callback) => {
    if (App.check_working()) {
      return
    }

    if (!App.openai_started) {
      App.irc_respond(channel, `OpenAI API Key is missing.`)
      return
    }

    let model = App.config.image_model || `gpt-image-2.5-flare`
    let size = `1024x1024`

    if (App.debug) {
      App.log(`Image Gen: ${model}`)
    }

    let client = App.openai_client

    if (!client) {
      return
    }

    App.working = true
    let result

    try {
      let ans = await client.images.generate({
        n: 1,
        model,
        size,
        prompt,
      })

      let item = ans?.data?.[0]

      if (item && (item.url || item.b64_json)) {
        result = {
          url: item.url,
          b64_json: item.b64_json,
        }
      }
    }
    catch (err) {
      App.log(err, `error`)
    }
    finally {
      App.working = false
    }

    if (result) {
      callback(result)
    }
  }

  App.check_working = () => {
    return App.working && !App.config.multiprocess
  }

  App.get_sysprompt = (messages) => {
    for (let item of messages) {
      if (item.role === `system`) {
        return item.content
      }
    }

    return ``
  }

  App.reset_model = async () => {
    if (App.llama_model) {
      try {
        await App.llama_model.dispose()
      }
      catch (err) {
        App.log(err, `error`)
      }

      App.llama_model = undefined
    }

    App.loaded_model = ``
  }
}
