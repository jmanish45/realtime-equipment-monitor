import { useEffect, useState } from "react";

const API_URL = "http://127.0.0.1:8000/api/equipment";
const TOGGLE_ERROR_URL = "http://127.0.0.1:8000/api/toggle-error";

function getBatteryColor(battery) {
  if (battery > 50) return "bg-emerald-500";
  if (battery > 20) return "bg-amber-400";
  return "bg-rose-500";
}

function formatTime(isoString) {
  const date = new Date(isoString);
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function App() {
  const [equipment, setEquipment] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [simulatingError, setSimulatingError] = useState(false);

  const fetchEquipment = async () => {
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error(`API returned status ${response.status}`);
      }
      const data = await response.json();
      setEquipment(data.equipment);
      setError(null);
    } catch (err) {
      setError(err.message || "Failed to connect to telemetry server.");
    } finally {
      setLoading(false);
    }
  };

  // Toggle simulated 503 error on the FastAPI backend
  const handleToggleError = async () => {
    try {
      const response = await fetch(TOGGLE_ERROR_URL, { method: "POST" });
      const data = await response.json();
      setSimulatingError(data.simulate_error);
      // Immediately fetch so the UI reflects the change right away
      fetchEquipment();
    } catch (err) {
      setError("Could not reach backend to toggle error simulation.");
    }
  };

  // Automatic 3-second polling with proper cleanup
  useEffect(() => {
    fetchEquipment();
    const intervalId = setInterval(fetchEquipment, 3000);
    return () => clearInterval(intervalId);
  }, []);

  const filteredEquipment = equipment.filter((item) => {
    const matchesSearch =
      item.id.toLowerCase().includes(search.toLowerCase()) ||
      item.name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "ALL" || item.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
                FlytBase Fleet Dashboard
              </h1>
              <span
                className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                  error
                    ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                    : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    error ? "bg-rose-500" : "bg-emerald-400 animate-pulse"
                  }`}
                />
                {error ? "Disconnected" : "Live (3s)"}
              </span>
            </div>
            <p className="text-slate-400 text-sm mt-1">
              Real-time telemetry monitor for autonomous drones & docks
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleToggleError}
              className={`px-4 py-2 rounded-lg text-sm font-medium border transition ${
                simulatingError
                  ? "bg-rose-600 border-rose-500 text-white hover:bg-rose-500"
                  : "bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {simulatingError ? "Restore Server" : "Simulate Error"}
            </button>
            <button
              onClick={fetchEquipment}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 rounded-lg text-sm font-medium transition"
            >
              Refresh Now
            </button>
          </div>
        </header>

        {/* Search & Status Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <input
            type="text"
            placeholder="Search by ID or name (e.g. DRONE-01)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
          <div className="flex gap-2">
            {["ALL", "ONLINE", "OFFLINE"].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition ${
                  statusFilter === status
                    ? "bg-sky-600 border-sky-500 text-white"
                    : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-20 text-slate-400">
            Loading fleet telemetry...
          </div>
        )}

        {/* Error Banner (keeps last known data visible below) */}
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-200 text-sm">
            <strong>Telemetry Error:</strong> {error}. Showing last known fleet
            state.
          </div>
        )}

        {/* Equipment Cards Grid */}
        {!loading && filteredEquipment.length === 0 ? (
          <div className="text-center py-16 text-slate-500 border border-dashed border-slate-800 rounded-xl">
            No equipment matches your search or filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredEquipment.map((item) => (
              <div
                key={item.id}
                className={`bg-slate-900 border rounded-xl p-5 flex flex-col gap-4 transition ${
                  error ? "border-rose-900/50 opacity-80" : "border-slate-800"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold">{item.id}</h2>
                    <p className="text-xs text-slate-400">{item.name}</p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      item.status === "ONLINE"
                        ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                        : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-400">Battery</span>
                    <span className="font-medium">{item.battery}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${getBatteryColor(
                        item.battery,
                      )}`}
                      style={{ width: `${item.battery}%` }}
                    />
                  </div>
                </div>

                <div className="text-xs text-slate-500 pt-2 border-t border-slate-800/80">
                  Last updated:{" "}
                  <span className="text-slate-300">
                    {formatTime(item.last_updated)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
