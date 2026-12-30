import type { ComponentProps } from "react";

const baseStyle = "cursor-pointer rounded-md border px-3 py-1 font-medium disabled:opacity-60";
export const buttonStyle = `${baseStyle} border-line bg-subtle hover:bg-line/50`;

const styles = {
  default: buttonStyle,
  primary: `${baseStyle} border-success bg-success text-white hover:bg-success/90`,
  danger: `${buttonStyle} text-danger`,
};

type ButtonProps = ComponentProps<"button"> & { variant?: keyof typeof styles };

export function Button({ variant = "default", ...props }: ButtonProps) {
  return <button type="button" className={styles[variant]} {...props} />;
}
