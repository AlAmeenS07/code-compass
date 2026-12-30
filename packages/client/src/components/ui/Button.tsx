import type { ComponentProps } from "react";

export const buttonStyle =
  "cursor-pointer rounded-md border border-line bg-subtle px-3 py-1 font-medium hover:bg-line/50";

export function Button(props: ComponentProps<"button">) {
  return <button type="button" className={buttonStyle} {...props} />;
}
