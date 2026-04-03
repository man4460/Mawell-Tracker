export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-x-hidden px-4 py-8 sm:py-12">
      <div
        className="pointer-events-none absolute inset-0 opacity-90"
        style={{
          background: `
            radial-gradient(ellipse 80% 50% at 50% -20%, rgb(232 232 255), transparent),
            radial-gradient(ellipse 60% 40% at 100% 50%, rgb(224 242 254 / 0.7), transparent),
            radial-gradient(ellipse 50% 35% at 0% 80%, rgb(237 233 254 / 0.5), transparent)
          `,
        }}
      />
      <div className="relative z-10 flex w-full max-w-md flex-col items-center justify-center">{children}</div>
    </div>
  );
}
