export default function GlobalLoading() {
  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f8fafc",
        flexDirection: "column"
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          border: "4px solid #e5e7eb",
          borderTop: "4px solid #ec407a",
          borderRadius: "50%",
          animation: "spin 1s linear infinite"
        }}
      />
      <p style={{ marginTop: 16, color: "#6b7280" }}>
        Memuat aplikasi...
      </p>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
