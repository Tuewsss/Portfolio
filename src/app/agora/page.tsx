import type { Metadata } from "next";
import { Explore } from "@/components/explore/Explore";

// Prévia provisória do Explore. Quando a tela de entrada ficar pronta, ele passa a
// morar lá (embaixo do menu) e esta rota sai.
export const metadata: Metadata = { title: "Agora — Mateus" };

export default function AgoraPage() {
  return (
    <div style={{ height: "100%", overflowY: "auto", paddingTop: 56 }}>
      <Explore />
    </div>
  );
}
