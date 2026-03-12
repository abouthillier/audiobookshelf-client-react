## NextJs client for audiobookshelf

This web client is in active development and will replace the current VueJS web client.

You can test using this docker image built for every commit:

```
ghcr.io/audiobookshelf/audiobookshelf-react:latest
```

For testing, it is recommended that you use a separate config & libraries from your production server.

### How to run locally

This assumes that you have [audiobookshelf](https://github.com/advplyr/audiobookshelf) locally.

1. git clone https://github.com/audiobookshelf/audiobookshelf-client-react.git
2. install dependencies: `cd audiobookshelf-client-react && npm ci`
3. Start the audiobookshelf server with the `REACT_CLIENT_PATH` env variable set to this project path. Or in the `dev.js` file add `ReactClientPath` to config.
4. In the audiobookshelf server repo run with `npm run dev` as usual. This will serve the NextJS app using HMR.

```js
// example dev.js file in audiobookshelf
const Path = require('path')

module.exports.config = {
  ConfigPath: Path.resolve('config'),
  MetadataPath: Path.resolve('metadata'),
  ReactClientPath: Path.resolve('../audiobookshelf-client-react')
}
```

#### Connecting to an existing Audiobookshelf server (e.g. Docker)

If your ABS server runs separately (e.g. in Docker) and you want to run the React client with `npm run dev` and have it talk to that server:

1. Copy `env.example` to `.env.local`.
2. Set `PORT` to the host port your server uses (e.g. `13378` if Docker maps `13378:80`).
3. If the server uses a context path (e.g. `CONTEXT_PATH=/audiobookshelf`), set `BASE_PATH=/audiobookshelf` in `.env.local`.
4. Run `npm run dev` in this repo and open the URL Next.js prints (e.g. http://localhost:3000). The React app will call your existing server for login and API.

Note: The official Docker image does not run the React client with HMR; it serves the built Vue client. Using `.env.local` lets you develop the React client locally while pointing at any ABS instance.

#### Running in prod

1. `npm run build` this NextJS app
2. Start the audiobookshelf server with `npm run start-dev` (uses the dev.js file w/ production)
