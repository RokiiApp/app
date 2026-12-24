import { RokiiMenu } from "./RokiiMenu"
import { RokiiTray } from "./RokiiTray"

export class TrayMenu {
    private static activeTray: TrayMenu | null = null
    private static operationQueue: Promise<void> = Promise.resolve()

    private constructor(
        public menu: RokiiMenu,
        public tray: RokiiTray
    ) { }

    static async create(type: "standard" | "development") {
        return this.enqueue(async () => {
            const rokiiMenu = await RokiiMenu.createMenu(type)
            const rokiiTray = await RokiiTray.create(rokiiMenu.menu)
            const trayMenu = new TrayMenu(rokiiMenu, rokiiTray)

            this.activeTray = trayMenu
            return trayMenu
        })
    }

    async setMenuType(type: "standard" | "development") {
        // Create a new menu based on the type

        const newMenu = await RokiiMenu.createMenu(type)

        // Set the menu to the tray
        await this.tray.setMenu(newMenu)
    }

    async delete() {
        await TrayMenu.enqueue(async () => {
            // Tauri tray icons are native resources and should not be recreated
            // during React effect remounts or hot reload cleanup.
            if (TrayMenu.activeTray !== this) return
        })
    }

    private static enqueue<T>(operation: () => Promise<T>): Promise<T> {
        const result = this.operationQueue.then(operation, operation)
        this.operationQueue = result.then(() => undefined, () => undefined)

        return result
    }
}
