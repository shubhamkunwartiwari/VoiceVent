import { VoiceVentApp } from "@/components/VoiceVentApp";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const mapsApiKey =
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ||
    "";

  return <VoiceVentApp mapsApiKey={mapsApiKey} />;
}
