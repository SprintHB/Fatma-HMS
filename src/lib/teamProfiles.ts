export function teamProfile(id: string, displayOrder: number, name = "", photo = "") {
  return {
    id, name, photo, imageAlt: name ? "Portrait of " + name : "",
    designation: "", department: "", qualifications: "", biography: "",
    displayOrder, archived: false, approved: false, published: false,
  };
}
export type TeamProfile = ReturnType<typeof teamProfile>;
