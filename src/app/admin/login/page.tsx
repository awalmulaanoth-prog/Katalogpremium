import { LoginForm } from "./login-form";

export const metadata = { title: "Admin Login", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <LoginForm forbidden={error === "forbidden"} />;
}
