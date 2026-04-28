import { useTenant } from "../tenant/TenantContext";

export default function TenantSwitcher() {
  const { businesses, activeBusiness, changeBusiness } = useTenant();

  if (!businesses.length) return null;

  return (
    <select
      value={activeBusiness?.id || ""}
      onChange={(e) => {
        const selected = businesses.find(
          (b) => b.id === e.target.value
        );
        changeBusiness(selected);
      }}
      style={{
        marginRight: 12,
        padding: "6px 10px",
        borderRadius: 6
      }}
    >
      {businesses.map((b) => (
        <option key={b.id} value={b.id}>
          {b.name}
        </option>
      ))}
    </select>
  );
}
