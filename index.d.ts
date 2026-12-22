export interface Component {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly group?: string;
  readonly label?: string;
  readonly wide?: boolean;
  readonly research?: boolean;
  readonly usage: string;
  readonly states: readonly string[];
  readonly html: string;
}

export const components: readonly Component[];
export const tokens: Readonly<Record<"light" | "dark" | "shared", Readonly<Record<string, string>>>>;
export const styles: Readonly<Record<"tokens.css" | "components.css", string>>;
export function getComponent(id: string): Component | undefined;
