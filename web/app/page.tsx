import Concept from "@/components/Concept";
import EarlyAccess from "@/components/EarlyAccess";
import Founder from "@/components/Founder";
import Hero from "@/components/Hero";
import Journal from "@/components/Journal";
import Marquee from "@/components/Marquee";
import Story from "@/components/Story";
import TubeScroll from "@/components/TubeScroll";
import YourSay from "@/components/YourSay";

export default function Home() {
  return (
    <main>
      <TubeScroll />
      <Hero />
      <Marquee />
      <Story />
      <Concept />
      <Founder />
      <Journal />
      <YourSay />
      <EarlyAccess />
    </main>
  );
}
