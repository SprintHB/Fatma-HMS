import { chatUrl } from "./communication";

// Reserve a blank window during the click. No patient data leaves before authorization.
export async function launchWhatsApp(
  newTab: boolean,
  authorize: () => Promise<{ phone: string; text: string }>,
) {
  const { availWidth, availHeight } = window.screen;
  const desktop = !newTab && availWidth >= 700 && availHeight >= 650 &&
    window.matchMedia("(min-width: 900px) and (pointer: fine)").matches;
  const width = Math.min(760, availWidth - 32);
  const height = Math.min(820, availHeight - 64);
  const left = Math.round(window.screenX + (window.outerWidth - width) / 2);
  const top = Math.round(window.screenY + Math.max(0, (window.outerHeight - height) / 2));
  const features = desktop
    ? `popup=yes,resizable=yes,scrollbars=yes,width=${width},height=${height},left=${left},top=${top}`
    : "";
  const target = window.open("about:blank", "_blank", features);
  if (!target) return false;
  try {
    target.opener = null;
    const { phone, text } = await authorize();
    if (target.closed) return false;
    target.location.replace(chatUrl(phone, text, desktop));
    return true;
  } catch (error) {
    target.close();
    throw error;
  }
}
