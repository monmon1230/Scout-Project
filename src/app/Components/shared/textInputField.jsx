export default function TextInputField({ label, placeholder, value, onChange, type = "text", error }) {
  return (
    <div className="mb-6">
      <label className="block text-sm font-bold text-emerald-900 mb-3 uppercase">
        {label}
      </label>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className={`w-full px-5 py-3.5 rounded-xl border-2 ${
          error ? "border-red-400" : "border-emerald-300"
        }`}
      />
      {error && <p className="text-red-600 text-xs mt-2">{error}</p>}
    </div>
  );
}