import { permanentRedirect } from "next/navigation";

export default function LegacyPrivacidadRedirect() {
  permanentRedirect("/politica-privacidad");
}
