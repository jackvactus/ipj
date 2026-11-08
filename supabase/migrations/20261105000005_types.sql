-- Nouvelles valeurs d'énumération. Elles sont isolées dans leur propre migration :
-- PostgreSQL interdit d'utiliser une valeur dans la transaction qui l'a créée.

alter type public.assessment_kind add value if not exists 'lesson_check';
alter type public.assessment_kind add value if not exists 'intermediate';

alter type public.exercise_kind add value if not exists 'identification';
alter type public.exercise_kind add value if not exists 'classement';
alter type public.exercise_kind add value if not exists 'reconnaissance';
alter type public.exercise_kind add value if not exists 'situation';

create type public.difficulty_level as enum ('facile', 'moyen', 'difficile');
create type public.resource_audience as enum ('all', 'staff');
