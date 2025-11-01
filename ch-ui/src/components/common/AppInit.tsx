import { useEffect, useState, ReactNode } from "react";
import { MultiStepLoader as Loader } from "@/components/ui/multi-step-loader";

declare global {
  interface Window {
    env?: {
      VITE_CLICKHOUSE_URL?: string;
      VITE_CLICKHOUSE_USER?: string;
      VITE_CLICKHOUSE_PASS?: string;
      VITE_CLICKHOUSE_USE_ADVANCED?: boolean;
      VITE_CLICKHOUSE_CUSTOM_PATH?: string;
      VITE_CLICKHOUSE_REQUEST_TIMEOUT?: number;
      VITE_BASE_PATH?: string;
    };
  }
}
import useAppStore from "@/store";
import { toast } from "sonner";

const AppInitializer = ({ children }: { children: ReactNode }) => {
  const loadingStates = [
    {
      text: "Initializing application...",
    },
    {
      text: "Checking if you are an admin...",
    },
    {
      text: "Loading metrics...",
    },
    {
      text: "Loading settings...",
    },
  ];

  const {
    initializeApp,
    error,
    setCredential,
    setCredentialSource,
    checkIsAdmin,
  } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);
  const [envChecked, setEnvChecked] = useState(false);

  // Effect to set credentials from environment variables
  useEffect(() => {
    // Check if credentials are set from environment variables
    // In development mode, use import.meta.env; in production, use window.env (injected by Docker)
    const envUrl = import.meta.env.VITE_CLICKHOUSE_URL || window.env?.VITE_CLICKHOUSE_URL;
    const envUser = import.meta.env.VITE_CLICKHOUSE_USER || window.env?.VITE_CLICKHOUSE_USER;
    const envPass = import.meta.env.VITE_CLICKHOUSE_PASS || window.env?.VITE_CLICKHOUSE_PASS;
    const envUseAdvanced = import.meta.env.VITE_CLICKHOUSE_USE_ADVANCED || window.env?.VITE_CLICKHOUSE_USE_ADVANCED;
    const envCustomPath = import.meta.env.VITE_CLICKHOUSE_CUSTOM_PATH || window.env?.VITE_CLICKHOUSE_CUSTOM_PATH;
    const envRequestTimeout = import.meta.env.VITE_CLICKHOUSE_REQUEST_TIMEOUT || window.env?.VITE_CLICKHOUSE_REQUEST_TIMEOUT;

    console.log("AppInit: Checking environment variables...");
    console.log("AppInit: envUrl:", envUrl ? "SET" : "NOT SET");
    console.log("AppInit: envUser:", envUser ? "SET" : "NOT SET");

    if (envUrl && envUser) {
      console.log("AppInit: Setting credentials from environment variables");
      setCredential({
        url: envUrl,
        username: envUser,
        password: envPass || "",
        useAdvanced: envUseAdvanced || false,
        customPath: envCustomPath || "",
        requestTimeout: Number(envRequestTimeout) || 30000,
      });
      setCredentialSource("env");
    }
    setEnvChecked(true);
  }, [setCredential, setCredentialSource]);

  // Effect to initialize the application after env check
  useEffect(() => {
    if (!envChecked) return;
    
    const init = async () => {
      try {
        await initializeApp();
        await checkIsAdmin();
      } catch (err) {
        console.error("Initialization failed:", err);
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, [envChecked, initializeApp, checkIsAdmin]);

  // Effect to handle initialization errors
  useEffect(() => {
    if (error) {
      toast.error(`Failed to initialize application: ${error}`);
    }
  }, [error]);

  // Loading state
  if (isLoading) {
    return (
      <Loader
        loadingStates={loadingStates}
        loading={isLoading}
        duration={1000}
      />
    );
  }

  return <>{children}</>;
};

export default AppInitializer;
