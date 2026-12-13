import { useAccess } from "@/features/users/accounts";
import { canVisit } from "@/router/access";
import { useNavigate, } from "react-router-dom";
import type { Student } from "@/features/students/types/student.types";
import { StudentDataStep } from "@/features/students/components/create/StudentDataStep";
import { StudentRegistrationHeader } from "@/features/students/components/create/StudentRegistrationHeader";

export const StudentCreatePage = () => {
  const {can} = useAccess();
  const navigate = useNavigate();

  const handleStudentCreated = (
    student: Student,
  ) => {
    const setup = `/admin/students/${student.id}/setup/guardians`;
    navigate(
      canVisit(setup,can) ? setup : `/admin/students/${student.id}`,
      {replace: true,},
    );
  };

  return (
    <div className="space-y-6">
      <StudentRegistrationHeader
        currentStep={1}
      />

      <StudentDataStep
        onStudentCreated={
          handleStudentCreated
        }
      />
    </div>
  );
};