export default function Logo({ className = "" }) {
  return (
    <div className={`flex items-center gap-2 font-bold text-lg ${className}`}>
      <img src="/logo.png" alt="" className="h-9 w-9" />
      GameVault
    </div>
  );
}