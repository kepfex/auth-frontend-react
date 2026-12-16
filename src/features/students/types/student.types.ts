import type { PhotoInfo } from "./student-photo.types";
import type {
  CreatePersonRequest,
  Person,
  UpdatePersonRequest,
} from "./person.types";

export type StudentStatus = "activo" | "inactivo" | "egresado";

export type StudentQrStatus = "active" | "inactive" | "missing";

export interface Student extends Partial<PhotoInfo> {
  id: number;
  person_id: number;

  student_code: string;
  status: StudentStatus;

  person: Person;

  qr_status?: StudentQrStatus;

  created_at: string;
}

export type PhotoFilter = "all" | "with" | "without";

export interface StudentFilters {
  has_photo?: 0 | 1;
  page?: number;
  per_page?: number;
  search?: string;
  status?: StudentStatus;
}

interface StudentBaseRequest {
  status?: StudentStatus;
}

export interface CreateStudentWithPersonRequest extends StudentBaseRequest {
  person: CreatePersonRequest;
  person_id?: never;
}

export interface CreateStudentWithPersonIdRequest extends StudentBaseRequest {
  person_id: number;
  person?: never;
}

export type CreateStudentRequest =
  | CreateStudentWithPersonRequest
  | CreateStudentWithPersonIdRequest;

export interface UpdateStudentRequest {
  student_code?: string;
  status?: StudentStatus;

  person?: UpdatePersonRequest;
}

export interface StudentPaginatedResponse {
  data: Student[];

  links: {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
  };

  meta: {
    current_page: number;
    from: number | null;
    last_page: number;
    path: string;
    per_page: number;
    to: number | null;
    total: number;
  };
}
