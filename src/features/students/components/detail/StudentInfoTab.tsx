import { Contact, MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Student } from "../../types/student.types";

function Datum({ label, value, wide }: { label: string; value?: string | null; wide?: boolean }) {
  return (
    <div className={wide ? "min-w-0 sm:col-span-2" : "min-w-0"}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words font-medium">{value || <span className="font-normal text-muted-foreground">Sin registrar</span>}</dd>
    </div>
  );
}

export function StudentInfoTab({ student }: { student: Student }) {
  const person = student.person;
  const birth = person.birth_date?.split("-").reverse().join("/");
  return (
    <div className="grid min-w-0 gap-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Contact className="size-4" />Datos personales</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <Datum label="Nombres" value={person.first_names} />
            <Datum label="Apellidos" value={[person.paternal_surname, person.maternal_surname].filter(Boolean).join(" ")} />
            <Datum label="Fecha de nacimiento" value={birth} />
            <Datum label="Sexo" value={person.sex === "F" ? "Femenino" : person.sex === "M" ? "Masculino" : null} />
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><MapPin className="size-4" />Contacto y residencia</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <Datum label="Teléfono" value={person.phone} />
            <Datum label="Correo electrónico" value={person.email} />
            <Datum label="Dirección" value={person.address} wide />
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
