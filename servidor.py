from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, EmailStr
import psycopg2
from psycopg2.extras import RealDictCursor
import os

app = FastAPI(title="Portal Calc API - S-GReat-InG")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DATABASE_URL = os.getenv("DATABASE_URL")

DB_CONFIG = {
    "dbname": "portal_calc_db",
    "user": "postgres",
    "password": "postgres",
    "host": "localhost",
    "port": "5432",
}

def get_conn():
    if DATABASE_URL:
        return psycopg2.connect(DATABASE_URL, cursor_factory=RealDictCursor)
    return psycopg2.connect(**DB_CONFIG, cursor_factory=RealDictCursor)

def inicializar_bd():
    """Crea las 3 tablas automáticamente si aún no existen (útil al desplegar en la nube)."""
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute("""
                CREATE TABLE IF NOT EXISTS visitantes (
                    correo VARCHAR(120) PRIMARY KEY,
                    nombre VARCHAR(60) NOT NULL,
                    apellidos VARCHAR(80) NOT NULL,
                    escuela_compania VARCHAR(100) NOT NULL,
                    estado VARCHAR(60) NOT NULL,
                    ciudad VARCHAR(60) NOT NULL,
                    fecha TIMESTAMP DEFAULT NOW()
                );
                CREATE TABLE IF NOT EXISTS comentarios (
                    id_comentario SERIAL PRIMARY KEY,
                    nombre_completo VARCHAR(150) NOT NULL,
                    correo_visitante VARCHAR(120) NOT NULL REFERENCES visitantes(correo) ON DELETE CASCADE,
                    tipo_comentario VARCHAR(30) NOT NULL,
                    mensaje TEXT NOT NULL,
                    fecha TIMESTAMP DEFAULT NOW()
                );
                CREATE TABLE IF NOT EXISTS contador_visitas (
                    id INT PRIMARY KEY,
                    total_visitas BIGINT NOT NULL DEFAULT 0
                );
                INSERT INTO contador_visitas (id, total_visitas) VALUES (1, 1) ON CONFLICT (id) DO NOTHING;
            """)
            conn.commit()
    finally:
        conn.close()

@app.on_event("startup")
def on_startup():
    inicializar_bd()

class NuevoComentario(BaseModel):
    tipo_comentario: str
    nombre: str
    apellidos: str
    escuela_compania: str
    estado: str
    ciudad: str
    correo: EmailStr
    mensaje: str

@app.get("/api/visitas")
def registrar_visita():
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute("UPDATE contador_visitas SET total_visitas = total_visitas + 1 WHERE id = 1 RETURNING total_visitas;")
            row = cur.fetchone()
            conn.commit()
            return {"total_visitas": row["total_visitas"] if row else 1}
    finally:
        conn.close()

@app.get("/api/comentarios")
def listar_comentarios():
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT
                    c.id_comentario,
                    c.tipo_comentario,
                    c.nombre_completo,
                    v.escuela_compania,
                    v.ciudad,
                    v.estado,
                    c.mensaje,
                    TO_CHAR(c.fecha, 'DD/MM/YYYY HH24:MI') AS fecha
                FROM comentarios c
                INNER JOIN visitantes v ON c.correo_visitante = v.correo
                ORDER BY c.id_comentario DESC;
            """)
            return cur.fetchall()
    finally:
        conn.close()

@app.post("/api/comentarios")
def crear_comentario(datos: NuevoComentario):
    if not all([datos.nombre.strip(), datos.apellidos.strip(), datos.escuela_compania.strip(),
                datos.estado.strip(), datos.ciudad.strip(), datos.mensaje.strip()]):
        raise HTTPException(status_code=400, detail="Todos los campos son obligatorios")

    nombre_completo = f"{datos.nombre.strip()} {datos.apellidos.strip()}"
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO visitantes (correo, nombre, apellidos, escuela_compania, estado, ciudad)
                VALUES (%s, %s, %s, %s, %s, %s)
                ON CONFLICT (correo) DO UPDATE SET
                    nombre = EXCLUDED.nombre,
                    apellidos = EXCLUDED.apellidos,
                    escuela_compania = EXCLUDED.escuela_compania,
                    estado = EXCLUDED.estado,
                    ciudad = EXCLUDED.ciudad;
            """, (datos.correo.strip().lower(), datos.nombre.strip(), datos.apellidos.strip(),
                  datos.escuela_compania.strip(), datos.estado.strip(), datos.ciudad.strip()))

            cur.execute("""
                INSERT INTO comentarios (nombre_completo, correo_visitante, tipo_comentario, mensaje)
                VALUES (%s, %s, %s, %s)
                RETURNING id_comentario;
            """, (nombre_completo, datos.correo.strip().lower(), datos.tipo_comentario.strip(), datos.mensaje.strip()))
            nuevo_id = cur.fetchone()["id_comentario"]
            conn.commit()
            return {"ok": True, "id_comentario": nuevo_id}
    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

@app.get("/")
def home():
    return FileResponse(os.path.join(BASE_DIR, "index.html"))

app.mount("/", StaticFiles(directory=BASE_DIR), name="static")
