---
name: sprint-notes
description: Prepare or update Scrum notes (planning, weekly meeting, review, retrospective) in docs/sprints/sprint-<n>.md from live GitHub milestone, issue, PR and board data. Use when the user asks for sprint notes, a standup/meeting summary, sprint status, or a sprint review/retro.
---

# Sprint notları

Notlar Türkçe yazılır ve `docs/sprints/` altında tutulur. Şablon: `docs/sprints/_template.md`.

## Adımlar

1. Hangi sprint ve hangi bölüm (planlama / toplantı / değerlendirme / retrospektif) olduğunu belirle.
   Belirtilmemişse açık milestone'lardan bitiş tarihi en yakın olanı al.
2. Veriyi topla (yalnız okuma):
   ```bash
   gh api repos/{owner}/{repo}/milestones --jq '.[] | {number,title,description,due_on,open_issues,closed_issues}'
   gh issue list --milestone "Sprint <n>" --state all --json number,title,state,assignees,labels
   gh pr list --state all --limit 30 --json number,title,author,state,mergedAt,body
   git log --since="<son not tarihi>" --oneline
   ```
   Her issue için kabul ölçütü kutucuklarının durumunu `gh issue view <no>` ile kontrol et.
3. `docs/sprints/sprint-<n>.md` yoksa şablondan oluştur ve `docs/sprints/README.md` tablosuna ekle.
   Varsa yalnız ilgili bölüme yeni tarihli girdi ekle; eski girdileri değiştirme.
4. Toplantı girdisi: **Bitenler** (birleşen PR'lar, kapanan issue'lar), **Sıradakiler**, **Engeller**.
   Her maddeyi kanıta bağla (`#12`, `PR #9`). Veride olmayan şeyi uydurma — bilinmeyeni kullanıcıya sor.
5. Risk varsa belirt: bitişe az gün kalmış ve açık `Zorunlu` issue var, atanmamış issue var, pano ile issue durumu uyuşmuyor.
6. Kullanıcıya kısa bir özet ver. Commit'i yalnız istenirse yap (`docs(sprints): …`).
