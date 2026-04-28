import { createContext, useContext, useState, useCallback } from "react";
import "./TabSystem.css";

const TabContext = createContext(null);

export function useTabSystem() {
  return useContext(TabContext);
}

export function TabProvider({ children }) {
  const [tabs, setTabs] = useState([
    { id: "dashboard", title: "Dashboard", closable: false }
  ]);
  const [activeTabId, setActiveTabId] = useState("dashboard");

  const openTab = useCallback((id, title) => {
    setTabs((prev) => {
      const exists = prev.find((t) => t.id === id);
      if (exists) {
        // Already open — just focus
        setActiveTabId(id);
        return prev;
      }
      setActiveTabId(id);
      return [...prev, { id, title, closable: true }];
    });
    setActiveTabId(id);
  }, []);

  const closeTab = useCallback((id) => {
    setTabs((prev) => {
      const idx = prev.findIndex((t) => t.id === id);
      if (idx === -1) return prev;

      const newTabs = prev.filter((t) => t.id !== id);

      // If closing active tab, switch to adjacent
      if (id === activeTabId) {
        if (newTabs.length > 0) {
          const newIdx = Math.min(idx, newTabs.length - 1);
          setActiveTabId(newTabs[newIdx].id);
        }
      }

      return newTabs;
    });
  }, [activeTabId]);

  const focusTab = useCallback((id) => {
    setActiveTabId(id);
  }, []);

  return (
    <TabContext.Provider value={{ tabs, activeTabId, openTab, closeTab, focusTab }}>
      {children}
    </TabContext.Provider>
  );
}

export function TabBar() {
  const { tabs, activeTabId, focusTab, closeTab } = useTabSystem();

  return (
    <div className="tab-bar">
      <div className="tab-bar-scroll">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`tab-item ${activeTabId === tab.id ? "active" : ""}`}
            onClick={() => focusTab(tab.id)}
          >
            <span className="tab-title">{tab.title}</span>
            {tab.closable && (
              <button
                className="tab-close"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
