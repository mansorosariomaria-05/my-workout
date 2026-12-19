export default function Toggle({ label, value, onChange }) {
  return (
    <label className="flex items-center justify-between py-1 cursor-pointer">
      <span className="text-app-text text-sm text-right min-w-0 break-words">{label}</span>
      <div
        onClick={() => onChange(!value)}
        className={`w-10 h-6 rounded-full transition-all relative flex-shrink-0 ${value ? 'bg-app-purple' : 'bg-app-bg border border-white/10'}`}
      >
        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${value ? 'left-5' : 'left-1'}`} />
      </div>
    </label>
  )
}
