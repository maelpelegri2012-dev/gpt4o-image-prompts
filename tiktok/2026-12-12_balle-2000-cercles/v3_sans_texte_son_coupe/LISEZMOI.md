# Balle et 2000 cercles, v3 (12/12/2026)

Corrections demandées :
- **plus de texte en haut** : ni l'accroche du début, ni « ELLE EST SORTIE ! » à la fin ;
- **musique baissée quand la balle est coincée** : à chaque pause où la balle rebondit dans un cercle sans pouvoir sortir, la musique descend de 22 dB (on l'entend à peine, il reste les « toc » des rebonds) ;
- **musique de nouveau à fond quand la balle ressort** et continue son chemin.

Le son : « There's absolutely not… » (No Wind Resistance! sped up), pris dans ton enregistrement d'écran à partir de son 0.

Les montées du son et les sorties de la balle sont calées sur la musique (10 pauses en tout) :
- sur les claps : 9,15 s, 10,87 s, 12,58 s, 14,29 s ;
- sur l'arrivée de la basse : 15,15 s ;
- sortie finale sur le drop : 20,72 s.

- `video_balle_v3_a_publier.mp4` : 23 s, 60 images/s, son à −14 LUFS. **La musique est déjà dedans** avec ses baisses : publie-la telle quelle, **sans ajouter le son dans TikTok**, sinon le son ajouté jouerait par-dessus sans les coupures.
- `couverture_v3.jpg` : couverture sans texte, compteur 2000.
- `description_a_coller.txt` : la description.

Réglages : `studio/videos/b03/rings.json`. La baisse se règle avec `"duck_db"` dans ce fichier, ou `--duck` pour `py/mix_rings.py`.
