import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const TenantContext = createContext(null);

export function TenantProvider({ children }) {
  const [businesses, setBusinesses] = useState([]);
  const [activeBusiness, setActiveBusiness] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBusinesses();
  }, []);

  const loadBusinesses = async () => {
    try {
      const res = await api.get("/businesses/my");
      setBusinesses(res.data);

      const saved = localStorage.getItem("activeBusiness");

      if (saved) {
        setActiveBusiness(JSON.parse(saved));
      } else if (res.data.length > 0) {
        setActiveBusiness(res.data[0]);
        localStorage.setItem(
          "activeBusiness",
          JSON.stringify(res.data[0])
        );
      }
    } catch {
      setBusinesses([]);
    } finally {
      setLoading(false);
    }
  };

  const changeBusiness = (business) => {
    setActiveBusiness(business);
    localStorage.setItem(
      "activeBusiness",
      JSON.stringify(business)
    );
  };

  return (
    <TenantContext.Provider
      value={{
        businesses,
        activeBusiness,
        changeBusiness,
        loading
      }}
    >
      {children}
    </TenantContext.Provider>
  );
}

export const useTenant = () => useContext(TenantContext);
