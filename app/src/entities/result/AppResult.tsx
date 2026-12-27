import { AppItem, Navigation } from "@rokii/api"
import { ComponentType, lazy } from "react"
import { Result } from "./Result"

type ExtensionAppProps = {
  extensionName: string
  appId: string
  previousTerm: string
}

const LazyExtensionApp = lazy(async () => {
  const module = await import("@/main/components/ExtensionApp")
  return { default: module.ExtensionApp as ComponentType<ExtensionAppProps> }
})

export class AppResult extends Result {
    appName: string

    constructor(action: AppItem, extensionName: string) {
      super(action, extensionName)

      this.appName = action.appName
    }

    async onSelect(_event: Event | React.SyntheticEvent, term: string, navigation: Navigation) {
      navigation.push(
        <LazyExtensionApp
          extensionName={this.extension}
          appId={this.appName}
          previousTerm={term}
        />
      )
    }
}
