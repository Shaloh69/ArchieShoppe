// Reference: design/references/pages/kiosk-welcome/ (the rebuilt kiosk's frame: one portrait 1080x1920 paper screen, no
// padded card frame around it; each screen brings its own ScreenHeader).
import "./rebuilt.css";

export default function RebuiltScreensLayout({ children }: { children: React.ReactNode }) {
  return <main className="kiosk-frame">{children}</main>;
}
