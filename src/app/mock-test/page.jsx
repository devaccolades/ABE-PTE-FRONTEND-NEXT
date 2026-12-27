"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import TopSection from "./mockComponent/TopSection";
import SideBar from "./mockComponent/SideBar";
import ExamComponent from "./mockComponent/ExamComponent";
import { mocktestStore } from "./mocktestStore";

export default function Page() {
  const [active, setActive] = useState(false);

  // The exam turns this off, and a question picked earlier can still be open on return.
  useEffect(() => {
    mocktestStore.getState().setIsMockTest(true);
  }, []);

  return (
    <>
      <Header
        variant="mock-test"
        onSelectQuestions={() => setActive((prev) => !prev)}
      >
        {active && <TopSection onClose={() => setActive(false)} />}
      </Header>

      <SideBar />
      <ExamComponent />
    </>
  );
}