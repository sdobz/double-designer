import { mountable } from "./needs.ts";

export const studyListPanel = mountable({
  name: "StudyList",
  needs: ["studies", "openStudy"],
  component: ({ studies, openStudy }) => (
    <>
      {studies.map((study) => (
        <button type="button" onClick={() => openStudy(study)}>
          {study.name}
        </button>
      ))}
    </>
  ),
});
