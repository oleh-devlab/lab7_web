-- Виконується автоматично лише при першому запуску контейнера PostgreSQL
-- (коли том db-data порожній).

CREATE TABLE IF NOT EXISTS items (
    id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- Назва обов'язкова і не може складатися лише з пробілів.
    name         varchar(200) NOT NULL
                 CHECK (length(btrim(name)) > 0),
    description  text         NOT NULL DEFAULT ''
                 CHECK (length(description) <= 2000),
    -- Ім'я файлу фото в директорії фото: UUID і розширення, яке сервер
    -- визначає за вмістом файлу. NULL — фото ще не завантажене.
    photo_file   varchar(64)  UNIQUE
                 CHECK (photo_file ~ '^[0-9a-f-]{36}\.(jpg|png|webp)$'),
    created_at   timestamptz  NOT NULL DEFAULT now(),
    updated_at   timestamptz  NOT NULL DEFAULT now()
);
