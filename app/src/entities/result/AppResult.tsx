import { AppItem, Navigation } from "@rokii/api"
import { ComponentType, lazy } from "react"
import { Result } from "./Result"

type ExtensionAppProps = {
  extensionName: string
  appId: string
  keepTerm: boolean
}

const LazyExtensionApp = lazy(async () => {
  const module = await import("@/main/routes/app")
  return { default: module.ExtensionApp as ComponentType<ExtensionAppProps> }
})

export class AppResult extends Result {
    appName: string
    keepTerm: boolean

    constructor(action: AppItem, extensionName: string) {
      super(action, extensionName)

      this.appName = action.appName
      this.keepTerm = action.keepTerm
    }

    async onSelect(_event: Event | React.SyntheticEvent, navigation: Navigation) {
      navigation.push(
        <LazyExtensionApp
          extensionName={this.extension}
          appId={this.appName}
          keepTerm={this.keepTerm}
        />
      )
    }
}
