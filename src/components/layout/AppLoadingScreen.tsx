export default function AppLoadingScreen() {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-primary text-white">
      <div className="flex flex-col items-center px-6 text-center">
        <img
          src="/isfmph-logo.webp"
          alt="ISFMPh"
          className="h-16 w-16 rounded-2xl object-cover shadow-xl shadow-primary-dark/30"
        />
        <div className="mt-6 h-1 w-44 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-1/2 animate-shimmer rounded-full bg-gradient-to-r from-transparent via-secondary-light to-transparent" />
        </div>
        <p className="mt-5 font-heading text-2xl font-bold">ISFMPh</p>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/65">
          Preparing the freediving medicine experience.
        </p>
      </div>
    </div>
  )
}
