import { PLUGINS_PATH } from "@/common/paths";
import { join } from "@tauri-apps/api/path";
import { readPluginFile } from "@/services/plugin-runtime/files";
import { ExternalPluginProxy, isIconPath } from "@/services/plugin-runtime/ExternalPluginProxy";
import type { PluginManifest } from "@rokii/api/manifest";
import { isApiVersionSupported } from "@/common/apiVersion";
import { toPackageName } from "./installed";

/**
 * Loads a plugin from its package.json `rokii` manifest without
 * spawning a Bun worker during discovery.
 *
 * Returns null instead of throwing if the plugin or manifest is invalid.
 */
export const loadPlugin = async (extensionName: string) => {
  const pluginDir = await join(PLUGINS_PATH, extensionName);
  const packageJsonPath = await join(pluginDir, "package.json");

  try {
    const raw = await readPluginFile(packageJsonPath);
    const pkgJson = JSON.parse(raw) as { name?: string; rokii?: PluginManifest };
    const manifest = pkgJson.rokii;

    // Its id gives access to its settings and secrets: no other plugin can claim it
    if (pkgJson.name !== toPackageName(extensionName)) {
      throw new Error(`The package in "${extensionName}" must be named ${toPackageName(extensionName)}`);
    }

    if (!manifest || typeof manifest !== "object") {
      throw new Error(`Missing "rokii" manifest in ${extensionName}/package.json`);
    }

    if (!isApiVersionSupported(manifest.minimumApiVersion)) {
      throw new Error(
        `Unsupported extension: ${extensionName} requires API ${manifest.minimumApiVersion}`
      );
    }

    if (manifest.icon !== undefined && !isIconPath(manifest.icon)) {
      throw new Error(`Plugin "${extensionName}" icon must be a path starting with "./"`);
    }

    const workerPath = manifest.worker
      ? await join(pluginDir, manifest.worker)
      : undefined;
    const apps = manifest.apps ?? [];
    if (!Array.isArray(apps)) {
      throw new Error(`Plugin "${extensionName}" manifest "apps" must be an array`);
    }
    if (!workerPath && apps.length === 0) {
      throw new Error(
        `Plugin "${extensionName}" must declare "rokii.worker" and/or "rokii.apps"`
      );
    }

    const appPaths = new Map<string, string>();
    for (const app of apps) {
      if (!app || typeof app.id !== "string" || !app.id.trim()) {
        throw new Error(`Plugin "${extensionName}" contains an app with an invalid id`);
      }
      if (typeof app.path !== "string" || !app.path.trim()) {
        throw new Error(`Plugin "${extensionName}" app "${app.id}" must declare a path`);
      }
      if (appPaths.has(app.id)) {
        throw new Error(`Plugin "${extensionName}" contains duplicate app id "${app.id}"`);
      }
      appPaths.set(app.id, await join(pluginDir, app.path));
      if (app.icon !== undefined && !isIconPath(app.icon)) {
        throw new Error(`Plugin "${extensionName}" app "${app.id}" icon must be a path starting with "./"`);
      }
    }

    return new ExternalPluginProxy(extensionName, pluginDir, manifest, workerPath, appPaths);
  } catch (error) {
    console.error(
      `[ExtensionModuleImporter] - Error loading plugin: ${extensionName}`,
      error
    );

    return null;
  }
};
