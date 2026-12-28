import type { ReactNode } from "react";
import type { AppContext } from "../extensions/AppContext";

export type AppProps = {
    previousTerm: string
}

export type App = {
    id: string;
    render: (context: AppContext, props: AppProps) => ReactNode;
}
