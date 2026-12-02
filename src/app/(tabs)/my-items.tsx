import { Redirect } from "expo-router";

// My items moved into the Me tab. This route stays so old links and
// deep links (…/my-items) still land on your listings.
export default function MyItemsRedirect() {
  return <Redirect href="/(tabs)/profile" />;
}
