"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { assets } from "@/assets/assets";

// A short, lightweight welcome for installed mobile Wilwa. The CSS artwork
// avoids downloading a full-screen bitmap before shoppers can start browsing.
export default function InitialLaunchScreen() {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const isInstalledPwa = window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
    const isPhoneViewport = window.matchMedia?.("(max-width: 767px)").matches;
    if (!isInstalledPwa || !isPhoneViewport) return undefined;

    setVisible(true);
    const leaveTimer = window.setTimeout(() => setLeaving(true), 500);
    const removeTimer = window.setTimeout(() => setVisible(false), 720);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className={`initial-launch-screen ${leaving ? "is-leaving" : ""}`} role="status" aria-label="Loading Wilwa">
      <div className="launch-glow launch-glow-one" aria-hidden="true" />
      <div className="launch-glow launch-glow-two" aria-hidden="true" />
      <div className="launch-content">
        <div className="launch-logo-wrap">
          <Image src={assets.logo} alt="Wilwa" width={210} height={56} priority sizes="210px" className="launch-logo" />
        </div>
        <p className="launch-tagline">Your marketplace, made easy.</p>
        <div className="launch-progress" aria-hidden="true"><span /></div>
      </div>
      <span className="launch-footer">SHOP LOCAL. LIVE BETTER.</span>
    </div>
  );
}
