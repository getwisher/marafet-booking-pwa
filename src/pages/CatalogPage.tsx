import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { api, DATA_MODE } from "../data/index.ts";

/** Корень сайта: список студий (для Кирилла). Клиенты приходят сразу по ссылке /s/<имя>/. */
export function CatalogPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ["studios"], queryFn: () => api.listStudios() });
  return (
    <div className="catalog">
      <div className="container" style={{ display: "grid", gap: 20, maxWidth: 720 }}>
        <p className="kicker" style={{ color: "#e8cf8f" }}>
          Онлайн-запись · детейлинг
        </p>
        <h1 style={{ fontSize: "clamp(32px, 6vw, 52px)", color: "#f2f2f2" }}>Студии</h1>
        {DATA_MODE === "memory" && <p className="small" style={{ color: "#b8b8b8" }}>Тестовый режим данных: записи хранятся в этом браузере.</p>}
        {isLoading && <div className="skeleton" style={{ height: 90 }} />}
        {error && <p role="alert">Не удалось загрузить список студий.</p>}
        {data?.map((s) => (
          <Link key={s.slug} to={`/s/${s.slug}`} className="card">
            <strong style={{ fontSize: 20 }}>{s.name}</strong>
            <span style={{ color: "#b8b8b8" }}>{s.tagline}</span>
            <span className="small" style={{ color: "#e8cf8f" }}>
              /s/{s.slug}/ {s.status === "sample" ? "· образец" : ""}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
