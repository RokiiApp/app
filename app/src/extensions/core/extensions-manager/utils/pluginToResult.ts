import { client } from "@/services/plugins";
import * as format from '../utils/format';
import { ExtensionInfo, ExtensionManagerItem } from "../types";

export const pluginToResult = (extension: ExtensionInfo, category: string): ExtensionManagerItem => {
    const title = format.name(extension.name);
    const subtitle = format.description(extension);

    return {
        title,
        subtitle,
        group: category,
        id: extension.name,
        keyword: [],
        autocomplete: title,
        run: () => {
            if (!extension.isSupported) {
                if (extension.isInstalled) {
                    void client.uninstallPackage(extension.name)
                }
                return
            }
            if (extension.updateAvailable) {
                void client.updatePackage(extension.name)
            } else if (extension.isInstalled) {
                void client.uninstallPackage(extension.name)
            } else {
                void client.installPackage(extension.name)
            }
        }
    }
};
