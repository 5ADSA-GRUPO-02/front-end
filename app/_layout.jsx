
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { FeedbackProvider } from "../contexts/FeedbackContext";

export default function RootLayout() {
  return (
    <FeedbackProvider>
      <StatusBar
        style="dark"
        backgroundColor="#F4F7FA"
      />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#F4F7FA" },
          animation: "slide_from_right",
        }}
      />
    </FeedbackProvider>
  );
}
