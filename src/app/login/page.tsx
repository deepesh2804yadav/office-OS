import { loginAction } from "@/actions/ops";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#1b242c] p-6">
      <div className="w-full max-w-md rounded-2xl bg-[#f4efe6] p-8 shadow-xl">
        <p className="font-serif text-4xl text-stone-900">OpsPilot</p>
        <p className="mt-2 text-sm text-stone-600">
          The intern never sleeps. The intern never commits money, dates, or
          scope. You still review every outbound.
        </p>
        <form action={loginAction} className="mt-8 space-y-4">
          <input type="hidden" name="next" value={params.next || "/dashboard"} />
          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-wide text-stone-500">
              Email
            </span>
            <input
              name="email"
              type="email"
              required
              defaultValue="intern@opspilot.local"
              className="w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs uppercase tracking-wide text-stone-500">
              Password
            </span>
            <input
              name="password"
              type="password"
              required
              defaultValue="opspilot"
              className="w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>
          {params.error ? (
            <p className="text-sm text-amber-800">Could not sign in. Try the demo accounts.</p>
          ) : null}
          <button className="w-full rounded-lg bg-teal-800 py-2.5 text-sm font-medium text-white">
            Enter the office
          </button>
        </form>
        <p className="mt-6 text-xs text-stone-500">
          Demo: intern@opspilot.local or founder@opspilot.local — password{" "}
          <code>opspilot</code>
        </p>
      </div>
    </div>
  );
}
