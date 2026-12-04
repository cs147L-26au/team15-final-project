import { useWindowDimensions } from "react-native";

import WelcomeArt from "../components/illustrations/WelcomeArt";
import OnboardingPage from "../components/OnboardingPage";
import { goBack } from "../lib/navigation";
import { expressive } from "../theme";

/**
 * Design proof for the Selli Expressive welcome (redesign review). The real tour in
 * app/onboarding.tsx is unchanged until all four pages are designed.
 */
export default function WelcomePreviewScreen() {
  const { width, height } = useWindowDimensions();
  // Big enough to lead the page, small enough that the copy never scrolls.
  const artWidth = Math.min(width - 32, height * 0.42);
  return (
    <OnboardingPage
      art={<WelcomeArt width={artWidth} />}
      body="Buy and sell with other Stanford students. Your next great find is closer than you think."
      eyebrow="Welcome to Selli"
      ground={expressive.cardinal}
      onClose={() => goBack("/settings")}
      onPrimary={() => goBack("/settings")}
      primaryLabel="Next"
      step={1}
      title={"Good finds.\nRight on campus."}
      total={4}
    />
  );
}
