import { ExtensionContext } from "..";
import type { ReactNode } from "react";

export type AppProps = {
    previousTerm: string
}

export type App = {
    id: string;
    render: (context: ExtensionContext, props: AppProps) => ReactNode;
}
