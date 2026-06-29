export default function Loader({ fullscreen = false }) {
  const spinner = (
    <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
  )

  if (fullscreen) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950">
        {spinner}
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center py-20">
      {spinner}
    </div>
  )
}
