import type { ComponentProps } from "react";

const baseStyle = "cursor-pointer rounded-md border px-3 py-1 font-medium disabled:opacity-60";
const primaryStyle = `${baseStyle} border-success bg-success text-white hover:bg-success/90`;

export const buttonStyle = `${baseStyle} border-line bg-subtle hover:bg-line/50`;

type ButtonProps = ComponentProps<"button"> & { isPrimary?: boolean };

export function Button({ isPrimary = false, ...props }: ButtonProps) {
  return <button type="button" className={isPrimary ? primaryStyle : buttonStyle} {...props} />;
}
