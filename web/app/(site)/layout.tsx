import Cursor from "@/components/Cursor";
import Loader from "@/components/Loader";
import SmoothScroll from "@/components/SmoothScroll";
import TubeScene from "@/components/TubeScene";

// The public site: preloader, smooth scroll, custom cursor and the one 3D tube. The admin page skips all of it.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Loader />
      <SmoothScroll />
      <Cursor />
      <TubeScene />
      {children}
    </>
  );
}
