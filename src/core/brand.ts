declare const brandSymbol: unique symbol;

export type Branded<T, B extends string> = T & { readonly [brandSymbol]: B };

export function brand<T, B extends string>(value: T, _name: B): Branded<T, B> {
  return value as Branded<T, B>;
}

export type SessionId = Branded<string, 'SessionId'>;
export type ToolId = Branded<string, 'ToolId'>;