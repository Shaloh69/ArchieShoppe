// Pass-through: the rebuilt auth pages bring their own shell (components/auth-shell).
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
