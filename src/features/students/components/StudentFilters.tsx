import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type {
  StudentStatus, PhotoFilter,
} from "../types/student.types";

type StatusFilter =
  | StudentStatus
  | "all";

interface StudentFiltersProps {
  photo: PhotoFilter;
  onPhotoChange: (value: PhotoFilter) => void;
  search: string;
  status: StatusFilter;

  onSearchChange: (
    value: string,
  ) => void;

  onStatusChange: (
    value: StatusFilter,
  ) => void;

  onClear: () => void;
}

export const StudentFilters = ({
  photo, onPhotoChange,
  search,
  status,
  onSearchChange,
  onStatusChange,
  onClear,
}: StudentFiltersProps) => {
  const hasFilters =
    search.trim() !== "" ||
    status !== "all" || photo !== "all";

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative min-w-0 basis-full xl:flex-1">
        <Search
          className="
            absolute left-3 top-1/2
            size-4
            -translate-y-1/2
            text-muted-foreground
          "
        />

        <Input
          aria-label="Buscar estudiantes"
          value={search}
          onChange={(event) =>
            onSearchChange(
              event.target.value,
            )
          }
          placeholder="Buscar por documento, nombres o código..."
          className="pl-9"
        />
      </div>

      <Select
        value={status}
        onValueChange={(value) =>
          onStatusChange(
            value as StatusFilter,
          )
        }
      >
        <SelectTrigger aria-label="Estado" className="w-full sm:w-44">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>

        <SelectContent>
          <SelectItem value="all">
            Todos los estados
          </SelectItem>

          <SelectItem value="activo">
            Activos
          </SelectItem>

          <SelectItem value="inactivo">
            Inactivos
          </SelectItem>

          <SelectItem value="egresado">
            Egresados
          </SelectItem>
        </SelectContent>
      </Select>

      <Select value={photo} onValueChange={value => onPhotoChange(value as PhotoFilter)}>
        <SelectTrigger aria-label="Fotografía" className="w-full sm:w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Foto · Todos</SelectItem>
          <SelectItem value="with">Con fotografía</SelectItem>
          <SelectItem value="without">Sin fotografía</SelectItem>
        </SelectContent>
      </Select>

      {hasFilters && (
        <Button
          type="button"
          variant="ghost"
          onClick={onClear}
        >
          <X className="size-4" />
          Limpiar
        </Button>
      )}
    </div>
  );
};