import { DataType, type IMemoryDb } from "pg-mem";

export function registerMemoryDatabaseFunctions(db: IMemoryDb): void {
  db.public.registerFunction({
    name: "decode",
    args: [DataType.text, DataType.text],
    returns: DataType.bytea,
    implementation: (value: string, format: BufferEncoding) => Buffer.from(value, format),
  });
  db.public.registerFunction({
    name: "encode",
    args: [DataType.bytea, DataType.text],
    returns: DataType.text,
    implementation: (value: Buffer, format: BufferEncoding) => Buffer.from(value).toString(format),
  });
  db.public.registerFunction({
    name: "strpos",
    args: [DataType.text, DataType.text],
    returns: DataType.integer,
    implementation: (value: string, part: string) => value.indexOf(part) + 1,
  });
  db.public.registerFunction({
    name: "jsonb_exists_any",
    args: [DataType.jsonb, db.public.getType(DataType.text).asArray()],
    returns: DataType.bool,
    implementation: (value: unknown[], keys: string[]) => value.some((element) => keys.includes(element as string)),
  });
}
