# Delhi Simulator implementation index

Companion to the [feature audit](phaser-audit.md). Snapshot of the working tree based on 5aeac01. Links point at definitions. The index covers named functions, methods, assigned callbacks, object painters and test cases. Inline anonymous callbacks belong to the enclosing entry. Data lists include module declarations, including types. Imports describe direct dependencies, not execution order.

## [vite.config.ts](../vite.config.ts)

Imports `@tailwindcss/vite`, `inkjs/full`, `vite`

Declarations [ink](../vite.config.ts#L6)

- [ink.transform](../vite.config.ts#L8) L8–12

## [src/game/DelhiScene.ts](../src/game/DelhiScene.ts)

Imports `./signals.ts`, `./traffic.ts`, `phaser`, `./finance.ts`, `./incidents.ts`, `./jobs.ts`, `./audio.ts`, `./bridge.ts`, `./config.ts`, `./map.ts`, `./save.ts`, `./simulation.ts`, `./story.ts`, `./textures.ts`, `./types.ts`, `./walkers.ts`

Declarations [KeyName](../src/game/DelhiScene.ts#L71) · [Target](../src/game/DelhiScene.ts#L74) · [Vehicle](../src/game/DelhiScene.ts#L82) · [SHOPFRONTS](../src/game/DelhiScene.ts#L92) · [SPEAKERS](../src/game/DelhiScene.ts#L95) · [WALK_SPEED](../src/game/DelhiScene.ts#L103) · [PUSH_SPEED](../src/game/DelhiScene.ts#L104) · [TOP_SPEED](../src/game/DelhiScene.ts#L105) · [THROTTLE](../src/game/DelhiScene.ts#L106) · [BRAKES](../src/game/DelhiScene.ts#L107) · [ROLLING](../src/game/DelhiScene.ts#L108) · [TRAFFIC_THROTTLE](../src/game/DelhiScene.ts#L109) · [STEP_OFF_SPEED](../src/game/DelhiScene.ts#L111) · [WORK_MINUTES_PER_TICK](../src/game/DelhiScene.ts#L112) · [DEPTH_CEILING](../src/game/DelhiScene.ts#L115) · [DEPTH_SHADE](../src/game/DelhiScene.ts#L116) · [DEPTH_GLOW](../src/game/DelhiScene.ts#L117) · [DelhiScene](../src/game/DelhiScene.ts#L121)

- [rupees](../src/game/DelhiScene.ts#L119) L119–119
- [DelhiScene.constructor](../src/game/DelhiScene.ts#L185) L185–189
- [DelhiScene.preload](../src/game/DelhiScene.ts#L191) L191–194
- [DelhiScene.create](../src/game/DelhiScene.ts#L196) L196–220
- [DelhiScene.resumePlayer](../src/game/DelhiScene.ts#L222) L222–235
- [DelhiScene.update](../src/game/DelhiScene.ts#L237) L237–262
- [DelhiScene.updateActivity](../src/game/DelhiScene.ts#L264) L264–280
- [DelhiScene.objects](../src/game/DelhiScene.ts#L284) L284–295
- [DelhiScene.addWall](../src/game/DelhiScene.ts#L297) L297–301
- [DelhiScene.buildMap](../src/game/DelhiScene.ts#L303) L303–331
- [DelhiScene.buildProps](../src/game/DelhiScene.ts#L333) L333–344
- [DelhiScene.prop](../src/game/DelhiScene.ts#L346) L346–348
- [DelhiScene.buildPeople](../src/game/DelhiScene.ts#L350) L350–370
- [DelhiScene.buildPeople.callback](../src/game/DelhiScene.ts#L362) L362–362
- [DelhiScene.buildPeople.visible](../src/game/DelhiScene.ts#L367) L367–367
- [DelhiScene.buildStreetLife](../src/game/DelhiScene.ts#L372) L372–385
- [DelhiScene.buildRoadHazards](../src/game/DelhiScene.ts#L387) L387–398
- [DelhiScene.buildMarketCrowd](../src/game/DelhiScene.ts#L400) L400–419
- [DelhiScene.animateAnimals](../src/game/DelhiScene.ts#L421) L421–432
- [DelhiScene.animateAnimals.callback](../src/game/DelhiScene.ts#L429) L429–429
- [DelhiScene.buildTraffic](../src/game/DelhiScene.ts#L434) L434–448
- [DelhiScene.drawWires](../src/game/DelhiScene.ts#L450) L450–475
- [DelhiScene.scatterLitter](../src/game/DelhiScene.ts#L478) L478–489
- [DelhiScene.buildPlayer](../src/game/DelhiScene.ts#L491) L491–503
- [DelhiScene.parkScooter](../src/game/DelhiScene.ts#L505) L505–512
- [DelhiScene.glow](../src/game/DelhiScene.ts#L514) L514–516
- [DelhiScene.buildShadows](../src/game/DelhiScene.ts#L518) L518–532
- [DelhiScene.followShadows](../src/game/DelhiScene.ts#L534) L534–539
- [DelhiScene.buildFestoonLights](../src/game/DelhiScene.ts#L541) L541–557
- [DelhiScene.buildWindowLights](../src/game/DelhiScene.ts#L559) L559–574
- [DelhiScene.buildLight](../src/game/DelhiScene.ts#L576) L576–595
- [DelhiScene.buildLight.shade](../src/game/DelhiScene.ts#L577) L577–585
- [DelhiScene.buildLight.shade.one](../src/game/DelhiScene.ts#L578) L578–583
- [DelhiScene.buildSmog](../src/game/DelhiScene.ts#L597) L597–614
- [DelhiScene.setupCamera](../src/game/DelhiScene.ts#L616) L616–621
- [DelhiScene.setupInput](../src/game/DelhiScene.ts#L623) L623–637
- [DelhiScene.setupTimers](../src/game/DelhiScene.ts#L639) L639–648
- [DelhiScene.setupTimers.callback](../src/game/DelhiScene.ts#L640) L640–640
- [DelhiScene.setupTimers.callback](../src/game/DelhiScene.ts#L644) L644–646
- [DelhiScene.bindCommands](../src/game/DelhiScene.ts#L650) L650–681
- [DelhiScene.bindCommands.borrow](../src/game/DelhiScene.ts#L653) L653–657
- [DelhiScene.bindCommands.toggleMute](../src/game/DelhiScene.ts#L658) L658–661
- [DelhiScene.bindCommands.newGame](../src/game/DelhiScene.ts#L662) L662–665
- [DelhiScene.bindCommands.chooseOption](../src/game/DelhiScene.ts#L666) L666–666
- [DelhiScene.bindCommands.setPaused](../src/game/DelhiScene.ts#L667) L667–679
- [DelhiScene.tick](../src/game/DelhiScene.ts#L685) L685–710
- [DelhiScene.afterTime](../src/game/DelhiScene.ts#L713) L713–721
- [DelhiScene.autosave](../src/game/DelhiScene.ts#L723) L723–726
- [DelhiScene.applyTimeOfDay](../src/game/DelhiScene.ts#L728) L728–745
- [DelhiScene.updateLighting](../src/game/DelhiScene.ts#L747) L747–761
- [DelhiScene.officeOpen](../src/game/DelhiScene.ts#L763) L763–765
- [DelhiScene.within](../src/game/DelhiScene.ts#L767) L767–769
- [DelhiScene.startAlarm](../src/game/DelhiScene.ts#L773) L773–779
- [DelhiScene.askAlarm](../src/game/DelhiScene.ts#L781) L781–787
- [DelhiScene.stopAlarm](../src/game/DelhiScene.ts#L789) L789–795
- [DelhiScene.snoozeAlarm](../src/game/DelhiScene.ts#L797) L797–812
- [DelhiScene.leaveBed](../src/game/DelhiScene.ts#L814) L814–819
- [DelhiScene.sleep](../src/game/DelhiScene.ts#L821) L821–834
- [DelhiScene.collapse](../src/game/DelhiScene.ts#L836) L836–848
- [DelhiScene.fadeThrough](../src/game/DelhiScene.ts#L851) L851–863
- [DelhiScene.updateMovement](../src/game/DelhiScene.ts#L867) L867–895
- [DelhiScene.ride](../src/game/DelhiScene.ts#L898) L898–925
- [DelhiScene.updateHorn](../src/game/DelhiScene.ts#L927) L927–934
- [DelhiScene.scooterSpeed](../src/game/DelhiScene.ts#L936) L936–965
- [DelhiScene.slowDown](../src/game/DelhiScene.ts#L967) L967–969
- [DelhiScene.nearBull](../src/game/DelhiScene.ts#L971) L971–975
- [DelhiScene.checkImpact](../src/game/DelhiScene.ts#L977) L977–992
- [DelhiScene.hitsPedestrian](../src/game/DelhiScene.ts#L994) L994–1003
- [DelhiScene.startIncident](../src/game/DelhiScene.ts#L1005) L1005–1020
- [DelhiScene.showIncident](../src/game/DelhiScene.ts#L1022) L1022–1036
- [DelhiScene.chooseIncident](../src/game/DelhiScene.ts#L1038) L1038–1058
- [DelhiScene.bossCall](../src/game/DelhiScene.ts#L1060) L1060–1068
- [DelhiScene.lookAhead](../src/game/DelhiScene.ts#L1071) L1071–1074
- [DelhiScene.askHelmet](../src/game/DelhiScene.ts#L1076) L1076–1094
- [DelhiScene.startScooter](../src/game/DelhiScene.ts#L1097) L1097–1100
- [DelhiScene.askKick](../src/game/DelhiScene.ts#L1102) L1102–1109
- [DelhiScene.askKick.onCancel](../src/game/DelhiScene.ts#L1107) L1107–1107
- [DelhiScene.kick](../src/game/DelhiScene.ts#L1111) L1111–1127
- [DelhiScene.takeScooter](../src/game/DelhiScene.ts#L1130) L1130–1140
- [DelhiScene.dismount](../src/game/DelhiScene.ts#L1142) L1142–1153
- [DelhiScene.stepOffPoint](../src/game/DelhiScene.ts#L1156) L1156–1169
- [DelhiScene.callPolice](../src/game/DelhiScene.ts#L1174) L1174–1187
- [DelhiScene.updatePoliceStop](../src/game/DelhiScene.ts#L1190) L1190–1207
- [DelhiScene.helmetFine](../src/game/DelhiScene.ts#L1209) L1209–1228
- [DelhiScene.helmetFine.onComplete](../src/game/DelhiScene.ts#L1223) L1223–1223
- [DelhiScene.updateZone](../src/game/DelhiScene.ts#L1230) L1230–1240
- [DelhiScene.showZone](../src/game/DelhiScene.ts#L1243) L1243–1248
- [DelhiScene.awayAlpha](../src/game/DelhiScene.ts#L1251) L1251–1254
- [DelhiScene.onPothole](../src/game/DelhiScene.ts#L1256) L1256–1261
- [DelhiScene.bumpTraffic](../src/game/DelhiScene.ts#L1263) L1263–1273
- [DelhiScene.cruiseSpeed](../src/game/DelhiScene.ts#L1275) L1275–1278
- [DelhiScene.updateDriver](../src/game/DelhiScene.ts#L1280) L1280–1291
- [DelhiScene.updateTraffic](../src/game/DelhiScene.ts#L1294) L1294–1315
- [DelhiScene.updateOfficeDoor](../src/game/DelhiScene.ts#L1318) L1318–1327
- [DelhiScene.nearestTarget](../src/game/DelhiScene.ts#L1331) L1331–1358
- [DelhiScene.updateTarget](../src/game/DelhiScene.ts#L1360) L1360–1372
- [DelhiScene.learn](../src/game/DelhiScene.ts#L1374) L1374–1376
- [DelhiScene.promptFor](../src/game/DelhiScene.ts#L1378) L1378–1406
- [DelhiScene.interact](../src/game/DelhiScene.ts#L1408) L1408–1435
- [DelhiScene.interactOutside](../src/game/DelhiScene.ts#L1437) L1437–1463
- [DelhiScene.setDevice](../src/game/DelhiScene.ts#L1465) L1465–1471
- [DelhiScene.curtainLine](../src/game/DelhiScene.ts#L1473) L1473–1476
- [DelhiScene.toggleDevice](../src/game/DelhiScene.ts#L1478) L1478–1481
- [DelhiScene.toggleDoor](../src/game/DelhiScene.ts#L1483) L1483–1490
- [DelhiScene.applyDevices](../src/game/DelhiScene.ts#L1492) L1492–1510
- [DelhiScene.animateRoom](../src/game/DelhiScene.ts#L1512) L1512–1524
- [DelhiScene.openMenu](../src/game/DelhiScene.ts#L1529) L1529–1545
- [DelhiScene.moveChoice](../src/game/DelhiScene.ts#L1547) L1547–1553
- [DelhiScene.choose](../src/game/DelhiScene.ts#L1555) L1555–1562
- [DelhiScene.openWardrobe](../src/game/DelhiScene.ts#L1564) L1564–1588
- [DelhiScene.openStove](../src/game/DelhiScene.ts#L1590) L1590–1610
- [DelhiScene.cook](../src/game/DelhiScene.ts#L1612) L1612–1630
- [DelhiScene.openMeter](../src/game/DelhiScene.ts#L1632) L1632–1652
- [DelhiScene.openRent](../src/game/DelhiScene.ts#L1654) L1654–1672
- [DelhiScene.shopOption](../src/game/DelhiScene.ts#L1674) L1674–1682
- [DelhiScene.openShop](../src/game/DelhiScene.ts#L1684) L1684–1707
- [DelhiScene.openPetrolPump](../src/game/DelhiScene.ts#L1709) L1709–1738
- [DelhiScene.chooseFuel](../src/game/DelhiScene.ts#L1740) L1740–1764
- [DelhiScene.chooseFuel.onCancel](../src/game/DelhiScene.ts#L1762) L1762–1762
- [DelhiScene.offerWork](../src/game/DelhiScene.ts#L1768) L1768–1787
- [DelhiScene.startWork](../src/game/DelhiScene.ts#L1789) L1789–1795
- [DelhiScene.stopWork](../src/game/DelhiScene.ts#L1797) L1797–1803
- [DelhiScene.talkToBoss](../src/game/DelhiScene.ts#L1805) L1805–1811
- [DelhiScene.say](../src/game/DelhiScene.ts#L1816) L1816–1818
- [DelhiScene.speak](../src/game/DelhiScene.ts#L1820) L1820–1825
- [DelhiScene.voice](../src/game/DelhiScene.ts#L1828) L1828–1832
- [DelhiScene.placePopups](../src/game/DelhiScene.ts#L1835) L1835–1857
- [DelhiScene.setState](../src/game/DelhiScene.ts#L1859) L1859–1862
- [DelhiScene.publish](../src/game/DelhiScene.ts#L1864) L1864–1871
- [DelhiScene.onShutdown](../src/game/DelhiScene.ts#L1873) L1873–1876

## [src/game/art/home.ts](../src/game/art/home.ts)

Imports `./pix.ts`

Declarations [home](../src/game/art/home.ts#L37)

- [plaster](../src/game/art/home.ts#L4) L4–15
- [doorway](../src/game/art/home.ts#L18) L18–30
- [curtain](../src/game/art/home.ts#L32) L32–35
- [home.door-room.draw](../src/game/art/home.ts#L40) L40–47
- [home.main-gate.draw](../src/game/art/home.ts#L51) L51–57
- [home.neighbour-door.draw](../src/game/art/home.ts#L61) L61–69
- [home.window-view.draw](../src/game/art/home.ts#L74) L74–86
- [home.window-frame.draw](../src/game/art/home.ts#L90) L90–97
- [home.curtains.draw](../src/game/art/home.ts#L101) L101–109
- [home.bed.draw](../src/game/art/home.ts#L113) L113–133
- [home.side-table.draw](../src/game/art/home.ts#L137) L137–142
- [home.phone.draw](../src/game/art/home.ts#L146) L146–146
- [home.wardrobe.draw](../src/game/art/home.ts#L151) L151–169
- [home.kitchen.draw](../src/game/art/home.ts#L173) L173–187
- [home.flame.draw](../src/game/art/home.ts#L191) L191–195
- [home.pot.draw](../src/game/art/home.ts#L199) L199–201
- [home.cylinder.draw](../src/game/art/home.ts#L205) L205–211
- [home.purifier.draw](../src/game/art/home.ts#L216) L216–221
- [home.fan.draw](../src/game/art/home.ts#L225) L225–234
- [home.tubelight.draw](../src/game/art/home.ts#L238) L238–244
- [home.switch.draw](../src/game/art/home.ts#L248) L248–251
- [home.calendar.draw](../src/game/art/home.ts#L255) L255–260
- [home.poster.draw](../src/game/art/home.ts#L264) L264–270
- [home.rug.draw](../src/game/art/home.ts#L274) L274–292
- [home.bucket.draw](../src/game/art/home.ts#L296) L296–299
- [home.slippers.draw](../src/game/art/home.ts#L303) L303–308
- [home.shelf.draw](../src/game/art/home.ts#L312) L312–316
- [home.shoe-rack.draw](../src/game/art/home.ts#L320) L320–324
- [home.drum.draw](../src/game/art/home.ts#L328) L328–334
- [home.meter.draw](../src/game/art/home.ts#L338) L338–345
- [home.stairs-door.draw](../src/game/art/home.ts#L349) L349–355
- [home.bulb.draw](../src/game/art/home.ts#L359) L359–364
- [home.water-tank.draw](../src/game/art/home.ts#L368) L368–374
- [wardrobeContents](../src/game/art/home.ts#L378) L378–392

## [src/game/art/icons.ts](../src/game/art/icons.ts)

Imports `../config.ts`, `./pix.ts`

Declarations [drawn](../src/game/art/icons.ts#L5) · [IconId](../src/game/art/icons.ts#L140) · [icons](../src/game/art/icons.ts#L142)

- [drawn.tea](../src/game/art/icons.ts#L6) L6–13
- [drawn.noodles](../src/game/art/icons.ts#L14) L14–22
- [drawn.dal_rice](../src/game/art/icons.ts#L23) L23–33
- [drawn.samosa](../src/game/art/icons.ts#L34) L34–39
- [drawn.groceries](../src/game/art/icons.ts#L40) L40–47
- [drawn.gas](../src/game/art/icons.ts#L48) L48–54
- [drawn.petrol](../src/game/art/icons.ts#L55) L55–61
- [drawn.power](../src/game/art/icons.ts#L62) L62–68
- [drawn.cash](../src/game/art/icons.ts#L69) L69–76
- [drawn.challan](../src/game/art/icons.ts#L77) L77–82
- [drawn.helmet](../src/game/art/icons.ts#L83) L83–89
- [drawn.hair](../src/game/art/icons.ts#L90) L90–98
- [drawn.boot](../src/game/art/icons.ts#L99) L99–104
- [drawn.walk](../src/game/art/icons.ts#L105) L105–112
- [drawn.sun](../src/game/art/icons.ts#L113) L113–117
- [drawn.snooze](../src/game/art/icons.ts#L118) L118–122
- [drawn.no](../src/game/art/icons.ts#L123) L123–128
- [outfit](../src/game/art/icons.ts#L131) L131–138

## [src/game/art/lockup.ts](../src/game/art/lockup.ts)

Imports `./people.ts`, `./pix.ts`, `../types.ts`

- [cell](../src/game/art/lockup.ts#L5) L5–18
- [drawLockup](../src/game/art/lockup.ts#L20) L20–37

## [src/game/art/office.ts](../src/game/art/office.ts)

Imports `./pix.ts`

Declarations [WOOD](../src/game/art/office.ts#L3) · [office](../src/game/art/office.ts#L23)

- [skyline](../src/game/art/office.ts#L5) L5–14
- [monitor](../src/game/art/office.ts#L16) L16–21
- [office.glass-door.draw](../src/game/art/office.ts#L27) L27–50
- [office.glass-door.draw.pane](../src/game/art/office.ts#L32) L32–37
- [office.skyline-sign.draw](../src/game/art/office.ts#L54) L54–60
- [office.office-window.draw](../src/game/art/office.ts#L64) L64–71
- [office.cubicle.draw](../src/game/art/office.ts#L75) L75–93
- [office.chair.draw](../src/game/art/office.ts#L97) L97–101
- [office.name-plate.draw](../src/game/art/office.ts#L105) L105–108
- [office.reception-desk.draw](../src/game/art/office.ts#L112) L112–120
- [office.boss-desk.draw](../src/game/art/office.ts#L124) L124–132
- [office.sofa.draw](../src/game/art/office.ts#L136) L136–144
- [office.coffee-table.draw](../src/game/art/office.ts#L148) L148–153
- [office.plant.draw](../src/game/art/office.ts#L157) L157–164
- [office.water-cooler.draw](../src/game/art/office.ts#L168) L168–174
- [office.pantry.draw](../src/game/art/office.ts#L178) L178–187
- [office.meeting-table.draw](../src/game/art/office.ts#L191) L191–199
- [office.whiteboard.draw](../src/game/art/office.ts#L203) L203–212
- [office.painting.draw](../src/game/art/office.ts#L216) L216–222
- [office.glass-front.draw](../src/game/art/office.ts#L227) L227–234
- [office.glass-side.draw](../src/game/art/office.ts#L238) L238–242
- [office.boss-rug.draw](../src/game/art/office.ts#L246) L246–251
- [office.planter.draw](../src/game/art/office.ts#L255) L255–261

## [src/game/art/people.ts](../src/game/art/people.ts)

Imports `../config.ts`, `./pix.ts`

Declarations [Look](../src/game/art/people.ts#L4) · [PERSON_FRAMES](../src/game/art/people.ts#L26) · [FORMAL](../src/game/art/people.ts#L236) · [people](../src/game/art/people.ts#L237)

- [shade](../src/game/art/people.ts#L18) L18–23
- [shade.channel](../src/game/art/people.ts#L20) L20–21
- [drawPerson](../src/game/art/people.ts#L28) L28–36
- [drawLegs](../src/game/art/people.ts#L38) L38–47
- [drawTorso](../src/game/art/people.ts#L49) L49–77
- [drawProfile](../src/game/art/people.ts#L79) L79–96
- [drawHead](../src/game/art/people.ts#L98) L98–128
- [person](../src/game/art/people.ts#L130) L130–136
- [person.draw](../src/game/art/people.ts#L135) L135–135
- [drawBareHead](../src/game/art/people.ts#L138) L138–144
- [drawRiderLegs](../src/game/art/people.ts#L146) L146–160
- [rider](../src/game/art/people.ts#L163) L163–184
- [rider.draw](../src/game/art/people.ts#L168) L168–183
- [pusher](../src/game/art/people.ts#L187) L187–209
- [pusher.draw](../src/game/art/people.ts#L192) L192–208
- [drawScooter](../src/game/art/people.ts#L212) L212–234

## [src/game/art/pix.ts](../src/game/art/pix.ts)

Declarations [Pix](../src/game/art/pix.ts#L2) · [FONT](../src/game/art/pix.ts#L90) · [Sprite](../src/game/art/pix.ts#L97) · [SpriteSet](../src/game/art/pix.ts#L106)

- [Pix.constructor](../src/game/art/pix.ts#L9) L9–13
- [Pix.offset](../src/game/art/pix.ts#L16) L16–19
- [Pix.dot](../src/game/art/pix.ts#L21) L21–33
- [Pix.rect](../src/game/art/pix.ts#L35) L35–37
- [Pix.clear](../src/game/art/pix.ts#L39) L39–41
- [Pix.oval](../src/game/art/pix.ts#L43) L43–47
- [Pix.line](../src/game/art/pix.ts#L49) L49–52
- [Pix.box](../src/game/art/pix.ts#L55) L55–59
- [Pix.specks](../src/game/art/pix.ts#L62) L62–66
- [Pix.specks.next](../src/game/art/pix.ts#L64) L64–64
- [Pix.outline](../src/game/art/pix.ts#L69) L69–77
- [Pix.outline.solid](../src/game/art/pix.ts#L70) L70–71
- [Pix.text](../src/game/art/pix.ts#L80) L80–86
- [render](../src/game/art/pix.ts#L108) L108–117

## [src/game/art/scale.ts](../src/game/art/scale.ts)

Declarations [PX_PER_M](../src/game/art/scale.ts#L2) · [REAL_SIZE_M](../src/game/art/scale.ts#L9)

## [src/game/art/shops.ts](../src/game/art/shops.ts)

Imports `./pix.ts`

Declarations [Building](../src/game/art/shops.ts#L7) · [STOREY](../src/game/art/shops.ts#L17) · [GROUND](../src/game/art/shops.ts#L18) · [ROOF](../src/game/art/shops.ts#L19) · [INK](../src/game/art/shops.ts#L20) · [PACKETS](../src/game/art/shops.ts#L164) · [mechanic](../src/game/art/shops.ts#L383) · [shops](../src/game/art/shops.ts#L403)

- [building](../src/game/art/shops.ts#L22) L22–54
- [building.draw](../src/game/art/shops.ts#L27) L27–52
- [awning](../src/game/art/shops.ts#L56) L56–65
- [roof](../src/game/art/shops.ts#L67) L67–83
- [storey](../src/game/art/shops.ts#L86) L86–116
- [sign](../src/game/art/shops.ts#L119) L119–127
- [sign.middle](../src/game/art/shops.ts#L124) L124–124
- [stairway](../src/game/art/shops.ts#L130) L130–138
- [shutter](../src/game/art/shops.ts#L140) L140–144
- [opening](../src/game/art/shops.ts#L147) L147–152
- [keeper](../src/game/art/shops.ts#L155) L155–162
- [shelves](../src/game/art/shops.ts#L166) L166–171
- [sachets](../src/game/art/shops.ts#L174) L174–182
- [sack](../src/game/art/shops.ts#L184) L184–190
- [crate](../src/game/art/shops.ts#L192) L192–196
- [generalStore](../src/game/art/shops.ts#L199) L199–220
- [salon](../src/game/art/shops.ts#L223) L223–248
- [mobileShop](../src/game/art/shops.ts#L251) L251–278
- [sweetShop](../src/game/art/shops.ts#L281) L281–302
- [cross](../src/game/art/shops.ts#L304) L304–307
- [clinic](../src/game/art/shops.ts#L310) L310–329
- [tailor](../src/game/art/shops.ts#L332) L332–357
- [flats](../src/game/art/shops.ts#L360) L360–375
- [shop](../src/game/art/shops.ts#L378) L378–381
- [mechanic.draw](../src/game/art/shops.ts#L385) L385–400
- [sewingMachine](../src/game/art/shops.ts#L415) L415–426
- [sweetCase](../src/game/art/shops.ts#L428) L428–440
- [salonFront](../src/game/art/shops.ts#L442) L442–457
- [storeCounter](../src/game/art/shops.ts#L459) L459–477
- [cooler](../src/game/art/shops.ts#L479) L479–489

## [src/game/art/street.ts](../src/game/art/street.ts)

Imports `./people.ts`, `./pix.ts`

Declarations [LITTER](../src/game/art/street.ts#L16) · [street](../src/game/art/street.ts#L25)

- [leaves](../src/game/art/street.ts#L4) L4–14
- [street.scooter.draw](../src/game/art/street.ts#L26) L26–26
- [street.tea-stall.draw](../src/game/art/street.ts#L29) L29–54
- [street.petrol-canopy.draw](../src/game/art/street.ts#L58) L58–70
- [street.petrol-pump.draw](../src/game/art/street.ts#L74) L74–82
- [street.auto.draw](../src/game/art/street.ts#L86) L86–115
- [street.car.draw](../src/game/art/street.ts#L119) L119–144
- [street.veg-cart.draw](../src/game/art/street.ts#L148) L148–160
- [street.tree.draw](../src/game/art/street.ts#L164) L164–172
- [street.bush.draw](../src/game/art/street.ts#L174) L174–174
- [street.bench.draw](../src/game/art/street.ts#L177) L177–181
- [street.street-light.draw](../src/game/art/street.ts#L185) L185–190
- [street.power-pole.draw](../src/game/art/street.ts#L194) L194–201
- [street.bull.draw](../src/game/art/street.ts#L205) L205–228
- [street.cow.draw](../src/game/art/street.ts#L232) L232–247
- [street.dog.draw](../src/game/art/street.ts#L251) L251–258
- [street.trash-heap.draw](../src/game/art/street.ts#L262) L262–272
- [street.trash-bin.draw](../src/game/art/street.ts#L276) L276–283
- [street.litter.draw](../src/game/art/street.ts#L285) L285–285
- [street.puddle.draw](../src/game/art/street.ts#L288) L288–292
- [street.pothole.draw](../src/game/art/street.ts#L296) L296–300
- [street.manhole.draw](../src/game/art/street.ts#L304) L304–308
- [street.bus-stop.draw](../src/game/art/street.ts#L312) L312–322
- [street.cone.draw](../src/game/art/street.ts#L326) L326–331

## [src/game/art/surfaces.ts](../src/game/art/surfaces.ts)

Imports `../traffic.ts`, `../config.ts`

Declarations [Brush](../src/game/art/surfaces.ts#L4)

- [falloff](../src/game/art/surfaces.ts#L6) L6–12
- [crossing](../src/game/art/surfaces.ts#L14) L14–24
- [gutter](../src/game/art/surfaces.ts#L26) L26–33
- [rainwater](../src/game/art/surfaces.ts#L35) L35–50
- [road](../src/game/art/surfaces.ts#L52) L52–66
- [terrace](../src/game/art/surfaces.ts#L68) L68–89
- [interiors](../src/game/art/surfaces.ts#L91) L91–109
- [paintSurfaces](../src/game/art/surfaces.ts#L112) L112–115
- [windowLight](../src/game/art/surfaces.ts#L117) L117–133

## [src/game/audio.ts](../src/game/audio.ts)

Imports `howler`, `./types.ts`

Declarations [LoopName](../src/game/audio.ts#L10) · [EffectName](../src/game/audio.ts#L11) · [AudioEngine](../src/game/audio.ts#L13)

- [sound](../src/game/audio.ts#L6) L6–8
- [AudioEngine.isUnlocked](../src/game/audio.ts#L45) L45–47
- [AudioEngine.setMuted](../src/game/audio.ts#L49) L49–51
- [AudioEngine.setAlarmRinging](../src/game/audio.ts#L53) L53–56
- [AudioEngine.setLoop](../src/game/audio.ts#L59) L59–66
- [AudioEngine.runEngine](../src/game/audio.ts#L68) L68–74
- [AudioEngine.playFootstep](../src/game/audio.ts#L76) L76–80
- [AudioEngine.play](../src/game/audio.ts#L82) L82–84
- [AudioEngine.beep](../src/game/audio.ts#L86) L86–89
- [AudioEngine.playHonk](../src/game/audio.ts#L91) L91–94
- [AudioEngine.dispose](../src/game/audio.ts#L96) L96–101

## [src/game/bridge.ts](../src/game/bridge.ts)

Imports `./types.ts`

Declarations [SnapshotListener](../src/game/bridge.ts#L3) · [GameBridge](../src/game/bridge.ts#L5)

- [GameBridge.subscribe](../src/game/bridge.ts#L12) L12–20
- [GameBridge.publish](../src/game/bridge.ts#L22) L22–27
- [GameBridge.bindCommands](../src/game/bridge.ts#L29) L29–31
- [GameBridge.unbindCommands](../src/game/bridge.ts#L33) L33–35
- [GameBridge.getCommands](../src/game/bridge.ts#L37) L37–39

## [src/game/config.ts](../src/game/config.ts)

Declarations [TILE_SIZE](../src/game/config.ts#L1) · [MAP_COLS](../src/game/config.ts#L2) · [MAP_ROWS](../src/game/config.ts#L3) · [WORLD_WIDTH](../src/game/config.ts#L4) · [WORLD_HEIGHT](../src/game/config.ts#L5) · [MS_PER_GAME_MINUTE](../src/game/config.ts#L7) · [KMH](../src/game/config.ts#L10) · [SPEED](../src/game/config.ts#L13) · [AIR](../src/game/config.ts#L22) · [HEALTH](../src/game/config.ts#L32) · [POWER](../src/game/config.ts#L41) · [JOB](../src/game/config.ts#L50) · [OFFICE_HOURS](../src/game/config.ts#L62) · [SHOP_HOURS](../src/game/config.ts#L63) · [SCOOTER](../src/game/config.ts#L65) · [POLICE](../src/game/config.ts#L79) · [MONTH](../src/game/config.ts#L86) · [RENT](../src/game/config.ts#L88) · [GAS_REFILL_INR](../src/game/config.ts#L96) · [MEALS](../src/game/config.ts#L98) · [SHOP_ITEMS](../src/game/config.ts#L104) · [SHOPS](../src/game/config.ts#L118) · [OUTFITS](../src/game/config.ts#L130) · [ZONE_LABELS](../src/game/config.ts#L137)

## [src/game/content.test.ts](../src/game/content.test.ts)

Imports `node:assert/strict`, `node:fs`, `node:test`, `inkjs/full`, `./art/home.ts`, `./art/office.ts`, `./art/people.ts`, `./art/pix.ts`, `./art/scale.ts`, `./art/shops.ts`, `./art/street.ts`, `./config.ts`, `./map.ts`, `./save.ts`, `./simulation.ts`

Declarations [MapObject](../src/game/content.test.ts#L73) · [map](../src/game/content.test.ts#L82)

- [read](../src/game/content.test.ts#L17) L17–17
- [a save round-trips and resumes awake](../src/game/content.test.ts#L19)
- [corrupt or outdated saves are ignored](../src/game/content.test.ts#L43)
- [a save from the old, larger map keeps its progress and starts from the bed](../src/game/content.test.ts#L51)
- [a save from before helmets and hints still loads](../src/game/content.test.ts#L59)
- [blocked storage never throws into the game loop](../src/game/content.test.ts#L66)
- [objects](../src/game/content.test.ts#L85) L85–85
- [every knot the game asks for exists in the ink story](../src/game/content.test.ts#L87)
- [every prop and person on the map has a sprite](../src/game/content.test.ts#L110)
- [every interaction can be reached on foot from the bed](../src/game/content.test.ts#L116)
- [every sprite is drawn at its real size](../src/game/content.test.ts#L137)
- [every spot he can stand on belongs to the place it looks like](../src/game/content.test.ts#L158)
- [stock, wear and attendance survive saves and older saves get their own day’s delivery](../src/game/content.test.ts#L166)

## [src/game/createGame.ts](../src/game/createGame.ts)

Imports `phaser`, `./bridge.ts`, `./config.ts`, `./DelhiScene.ts`, `./save.ts`

- [viewSize](../src/game/createGame.ts#L8) L8–16
- [createGame](../src/game/createGame.ts#L18) L18–39
- [bindWindow](../src/game/createGame.ts#L41) L41–53
- [bindWindow.onResize](../src/game/createGame.ts#L42) L42–46

## [src/game/finance.test.ts](../src/game/finance.test.ts)

Imports `node:assert/strict`, `node:test`, `./config.ts`, `./finance.ts`, `./save.ts`, `./simulation.ts`

Declarations [start](../src/game/finance.test.ts#L8) · [applicant](../src/game/finance.test.ts#L9) · [point](../src/game/finance.test.ts#L10)

- [net pay is credited once and months without work stay missing](../src/game/finance.test.ts#L12)
- [banks price missed slips into offers and restrict eligibility](../src/game/finance.test.ts#L26)
- [one loan survives reload, debits every 30 days and closes after 12 EMIs](../src/game/finance.test.ts#L38)
- [a missed debit ends a time skip immediately, even on reload](../src/game/finance.test.ts#L54)
- [unanswered alarm follows game time and counts missed work](../src/game/finance.test.ts#L62)
- [blended XP95 boosts pull and speed proportionally until drained](../src/game/finance.test.ts#L69)
- [old saves keep cash and previously paid income without a second deposit](../src/game/finance.test.ts#L80)
- [excess deductions carry forward and salary clears before EMI on payday](../src/game/finance.test.ts#L89)

## [src/game/finance.ts](../src/game/finance.ts)

Imports `./config.ts`, `./types.ts`

Declarations [TERM](../src/game/finance.ts#L4) · [banks](../src/game/finance.ts#L8) · [Loan](../src/game/finance.ts#L14)

- [gameOver](../src/game/finance.ts#L23) L23–25
- [loanOffers](../src/game/finance.ts#L27) L27–40
- [borrow](../src/game/finance.ts#L42) L42–45
- [netSalary](../src/game/finance.ts#L47) L47–49
- [payMonth](../src/game/finance.ts#L51) L51–62
- [settleMidnight](../src/game/finance.ts#L64) L64–74

## [src/game/incidents.test.ts](../src/game/incidents.test.ts)

Imports `node:assert/strict`, `node:test`, `./incidents.ts`, `./jobs.ts`, `./save.ts`, `./simulation.ts`, `./types.ts`

- [street](../src/game/incidents.test.ts#L9) L9–11
- [dispute](../src/game/incidents.test.ts#L13) L13–18
- [a bull charges on foot, with a chance of a fracture and a smashed phone](../src/game/incidents.test.ts#L20)
- [speed increases the fall chance and a helmet reduces damage](../src/game/incidents.test.ts#L32)
- [the pedestrian is paid once, even if it ends the run, and Escape cannot dismiss the bill](../src/game/incidents.test.ts#L40)
- [continued argument brings the police and adds a bribe to the medical bill](../src/game/incidents.test.ts#L50)
- [custody crosses midnight, docks one shift per day and survives reload](../src/game/incidents.test.ts#L60)
- [ambulance, overnight treatment, medication and repairs each have distinct costs](../src/game/incidents.test.ts#L83)
- [meeting choices accrue wages plus one bonus and the fallback requires no phone](../src/game/incidents.test.ts#L104)
- [daily errands work at zero cash but cannot reverse game over](../src/game/incidents.test.ts#L116)
- [the lockup health penalty lasts through rest until medication is purchased](../src/game/incidents.test.ts#L127)
- [weekend detention withholds only the Saturday and Monday portions of shifts](../src/game/incidents.test.ts#L142)
- [a custody job pays once for each day served without creating salary slips](../src/game/incidents.test.ts#L151)

## [src/game/incidents.ts](../src/game/incidents.ts)

Imports `./finance.ts`, `./simulation.ts`, `./types.ts`

Declarations [Incident](../src/game/incidents.ts#L5) · [BRIBE](../src/game/incidents.ts#L14) · [AMBULANCE](../src/game/incidents.ts#L15) · [shifts](../src/game/incidents.ts#L36)

- [impact](../src/game/incidents.ts#L17) L17–34
- [jailDay](../src/game/incidents.ts#L42) L42–53
- [custodyMenu](../src/game/incidents.ts#L55) L55–69
- [settle](../src/game/incidents.ts#L71) L71–77
- [resolveIncident](../src/game/incidents.ts#L80) L80–98
- [damageList](../src/game/incidents.ts#L100) L100–107
- [recoveryMenu](../src/game/incidents.ts#L109) L109–119
- [incidentMenu](../src/game/incidents.ts#L121) L121–135

## [src/game/jobs.ts](../src/game/jobs.ts)

Imports `./finance.ts`, `./config.ts`, `./simulation.ts`, `./types.ts`

Declarations [JOBS](../src/game/jobs.ts#L6) · [Task](../src/game/jobs.ts#L13)

- [available](../src/game/jobs.ts#L15) L15–26
- [completeTask](../src/game/jobs.ts#L28) L28–44

## [src/game/map.ts](../src/game/map.ts)

Imports `./types.ts`

Declarations [Rect](../src/game/map.ts#L3) · [ZONE_RECTS](../src/game/map.ts#L6) · [DOORWAYS](../src/game/map.ts#L17) · [BED_POS](../src/game/map.ts#L24) · [WAKE_POS](../src/game/map.ts#L25) · [DESK_POS](../src/game/map.ts#L26) · [SCOOTER_START](../src/game/map.ts#L27) · [BURNER_POS](../src/game/map.ts#L28)

- [resolveZone](../src/game/map.ts#L30) L30–34

## [src/game/save.ts](../src/game/save.ts)

Imports `idb-keyval`, `zod`, `./config.ts`, `./map.ts`, `./simulation.ts`, `./types.ts`

Declarations [SAVE_KEY](../src/game/save.ts#L8) · [x](../src/game/save.ts#L10) · [y](../src/game/save.ts#L11) · [count](../src/game/save.ts#L13) · [stock](../src/game/save.ts#L14) · [saveSchema](../src/game/save.ts#L27) · [SaveGame](../src/game/save.ts#L97) · [Point](../src/game/save.ts#L99)

- [toSave](../src/game/save.ts#L104) L104–106
- [parseSave](../src/game/save.ts#L108) L108–121
- [restoreState](../src/game/save.ts#L123) L123–126
- [loadGame](../src/game/save.ts#L128) L128–137
- [saveGame](../src/game/save.ts#L140) L140–146
- [deleteSave](../src/game/save.ts#L148) L148–154

## [src/game/signals.ts](../src/game/signals.ts)

Imports `phaser`, `./traffic.ts`

Declarations [lamps](../src/game/signals.ts#L4) · [CrossingLights](../src/game/signals.ts#L26)

- [drawHead](../src/game/signals.ts#L10) L10–24
- [CrossingLights.constructor](../src/game/signals.ts#L31) L31–37
- [CrossingLights.update](../src/game/signals.ts#L39) L39–55
- [CrossingLights.draw](../src/game/signals.ts#L57) L57–59

## [src/game/simulation.test.ts](../src/game/simulation.test.ts)

Imports `node:assert/strict`, `node:test`, `./config.ts`, `./simulation.ts`, `./types.ts`

- [awake](../src/game/simulation.test.ts#L36) L36–40
- [formatClock handles morning, noon, evening, and wraparound](../src/game/simulation.test.ts#L42)
- [getAqiMeta maps Delhi thresholds cleanly](../src/game/simulation.test.ts#L50)
- [midnight starts a new day and resets the work day](../src/game/simulation.test.ts#L57)
- [HP always falls while awake, fastest on the street and slowest in clean air](../src/game/simulation.test.ts#L65)
- [the purifier cleans the room, less so with the door open, and not without power](../src/game/simulation.test.ts#L75)
- [the meter runs with the load, and an unpaid bill cuts the power until it is paid](../src/game/simulation.test.ts#L85)
- [sleeping at night restores HP and ends with the 7:00 alarm; by day it is a nap](../src/game/simulation.test.ts#L104)
- [snooze adds ten minutes and silences the alarm](../src/game/simulation.test.ts#L117)
- [cooking uses gas, groceries and time, and feeds him](../src/game/simulation.test.ts#L124)
- [riding burns petrol, and filling stops at the tank or the wallet](../src/game/simulation.test.ts#L135)
- [work accrues by the minute and stops at closing time](../src/game/simulation.test.ts#L146)
- [first rent comes due after payday and renews every 30 days](../src/game/simulation.test.ts#L154)
- [collapse fees can push cash below zero](../src/game/simulation.test.ts#L164)
- [late rent grows daily and eventually costs him his power](../src/game/simulation.test.ts#L172)
- [a working week is sustainable with food and clean air, but not without food](../src/game/simulation.test.ts#L181)
- [daylight is dark at night and bright at noon](../src/game/simulation.test.ts#L201)
- [the scooter starts on the first kick if he is lucky, and by the tenth at worst](../src/game/simulation.test.ts#L208)
- [traffic moves at real speeds next to someone walking](../src/game/simulation.test.ts#L214)
- [without a helmet the police turn up sooner or later, and both ways out cost money](../src/game/simulation.test.ts#L221)
- [groceries are finite per shop, unavailable at tea stalls and replenished overnight](../src/game/simulation.test.ts#L231)
- [shops enforce hours, affordability, appointments and service time](../src/game/simulation.test.ts#L246)
- [XP95 is billed independently and the pump cannot sell beyond its daily allocation](../src/game/simulation.test.ts#L262)
- [service consumes time and money and restores mileage and starting reliability](../src/game/simulation.test.ts#L272)
- [only time away after arrival during the shift reduces pay, including time shopping](../src/game/simulation.test.ts#L284)
- [the final shift counts toward the weekly appraisal and the bonus accrues once](../src/game/simulation.test.ts#L299)
- [53 minutes outside leave cash untouched and only reduce future wages](../src/game/simulation.test.ts#L311)
- [sleep before arrival docks only shift minutes from future salary](../src/game/simulation.test.ts#L326)
- [Sunday exempts naps, snoozes and absences and has no paid shift](../src/game/simulation.test.ts#L338)

## [src/game/simulation.ts](../src/game/simulation.ts)

Imports `./finance.ts`, `./config.ts`, `./types.ts`

Declarations [DAY](../src/game/simulation.ts#L18) · [Fuel](../src/game/simulation.ts#L345)

- [clamp](../src/game/simulation.ts#L20) L20–22
- [formatClock](../src/game/simulation.ts#L24) L24–31
- [getAqiMeta](../src/game/simulation.ts#L33) L33–39
- [initialHome](../src/game/simulation.ts#L41) L41–59
- [initialCondition](../src/game/simulation.ts#L61) L61–69
- [initialCommute](../src/game/simulation.ts#L71) L71–82
- [initialWork](../src/game/simulation.ts#L84) L84–96
- [createInitialState](../src/game/simulation.ts#L98) L98–126
- [daylight](../src/game/simulation.ts#L129) L129–133
- [unpaidBill](../src/game/simulation.ts#L137) L137–139
- [daysLate](../src/game/simulation.ts#L141) L141–143
- [hasPower](../src/game/simulation.ts#L145) L145–147
- [loadWatts](../src/game/simulation.ts#L150) L150–154
- [payElectricity](../src/game/simulation.ts#L156) L156–158
- [currentAqi](../src/game/simulation.ts#L162) L162–167
- [currentTemperature](../src/game/simulation.ts#L169) L169–174
- [healthDrainPerMin](../src/game/simulation.ts#L176) L176–178
- [healthLimit](../src/game/simulation.ts#L180) L180–182
- [tick](../src/game/simulation.ts#L184) L184–213
- [startNextDay](../src/game/simulation.ts#L215) L215–226
- [advanceMinutes](../src/game/simulation.ts#L228) L228–232
- [minutesUntil](../src/game/simulation.ts#L234) L234–236
- [isBedtime](../src/game/simulation.ts#L239) L239–241
- [applySleep](../src/game/simulation.ts#L243) L243–248
- [ringingMinute](../src/game/simulation.ts#L250) L250–252
- [applySnooze](../src/game/simulation.ts#L254) L254–256
- [applyCollapse](../src/game/simulation.ts#L259) L259–267
- [canCook](../src/game/simulation.ts#L271) L271–273
- [applyMeal](../src/game/simulation.ts#L275) L275–285
- [dailyStock](../src/game/simulation.ts#L287) L287–299
- [canBuy](../src/game/simulation.ts#L301) L301–309
- [buyItem](../src/game/simulation.ts#L311) L311–329
- [refillGas](../src/game/simulation.ts#L331) L331–333
- [kicksNeeded](../src/game/simulation.ts#L338) L338–343
- [scooterPerformance](../src/game/simulation.ts#L347) L347–349
- [fuelPrice](../src/game/simulation.ts#L351) L351–353
- [petrolToBuy](../src/game/simulation.ts#L356) L356–358
- [fillPetrol](../src/game/simulation.ts#L360) L360–370
- [burnPetrol](../src/game/simulation.ts#L372) L372–378
- [serviceScooter](../src/game/simulation.ts#L380) L380–384
- [policeAfterPx](../src/game/simulation.ts#L389) L389–391
- [payBribe](../src/game/simulation.ts#L393) L393–395
- [payChallan](../src/game/simulation.ts#L398) L398–400
- [isSunday](../src/game/simulation.ts#L404) L404–406
- [isWorkTime](../src/game/simulation.ts#L408) L408–410
- [qualifiesToday](../src/game/simulation.ts#L412) L412–415
- [applyWork](../src/game/simulation.ts#L417) L417–423
- [rentOwed](../src/game/simulation.ts#L425) L425–427
- [payRent](../src/game/simulation.ts#L429) L429–435
- [rentNote](../src/game/simulation.ts#L437) L437–442
- [buildSnapshot](../src/game/simulation.ts#L444) L444–455

## [src/game/story.ts](../src/game/story.ts)

Imports `inkjs`, `../story/delhi.ink`

Declarations [story](../src/game/story.ts#L4)

- [line](../src/game/story.ts#L7) L7–10

## [src/game/textures.ts](../src/game/textures.ts)

Imports `phaser`, `./config.ts`, `./art/surfaces.ts`, `./art/home.ts`, `./art/office.ts`, `./art/people.ts`, `./art/pix.ts`, `./art/shops.ts`, `./art/street.ts`

- [registerGameTextures](../src/game/textures.ts#L12) L12–28
- [registerLighting](../src/game/textures.ts#L30) L30–55

## [src/game/traffic.test.ts](../src/game/traffic.test.ts)

Imports `node:test`, `node:assert/strict`, `./traffic.ts`, `./walkers.ts`

Declarations [signal](../src/game/traffic.test.ts#L6) · [car](../src/game/traffic.test.ts#L7)

- [signals cycle at staggered offsets and amber lets committed vehicles clear](../src/game/traffic.test.ts#L9)
- [both lanes brake before the line, queue, and restart on green](../src/game/traffic.test.ts#L18)
- [only the closest obstacle in lane can trigger a horn, including riders and walkers](../src/game/traffic.test.ts#L34)
- [a walker may ignore the horn, step aside, and return to their route](../src/game/traffic.test.ts#L46)

## [src/game/traffic.ts](../src/game/traffic.ts)

Declarations [CROSSINGS](../src/game/traffic.ts#L1) · [STOP_OFFSET](../src/game/traffic.ts#L2) · [BRAKING](../src/game/traffic.ts#L3) · [Light](../src/game/traffic.ts#L5) · [Signal](../src/game/traffic.ts#L6) · [RoadUser](../src/game/traffic.ts#L7)

- [phaseAt](../src/game/traffic.ts#L9) L9–11
- [lightAt](../src/game/traffic.ts#L13) L13–15
- [stopDistance](../src/game/traffic.ts#L17) L17–27
- [speedLimit](../src/game/traffic.ts#L29) L29–31
- [roadAhead](../src/game/traffic.ts#L33) L33–46
- [waitingAtLight](../src/game/traffic.ts#L48) L48–51

## [src/game/types.ts](../src/game/types.ts)

Imports `./finance.ts`, `./incidents.ts`, `./art/icons.ts`, `./config.ts`

Declarations [GamePhase](../src/game/types.ts#L6) · [Mood](../src/game/types.ts#L8) · [ZoneId](../src/game/types.ts#L10) · [FacingDir](../src/game/types.ts#L12) · [OutfitId](../src/game/types.ts#L14) · [MealId](../src/game/types.ts#L15) · [ShopId](../src/game/types.ts#L16) · [ShopItemId](../src/game/types.ts#L17) · [Devices](../src/game/types.ts#L19) · [MenuOption](../src/game/types.ts#L28) · [Menu](../src/game/types.ts#L36) · [SimState](../src/game/types.ts#L41) · [AqiMeta](../src/game/types.ts#L101) · [SimSnapshot](../src/game/types.ts#L106) · [GameCommands](../src/game/types.ts#L116) · [Anchors](../src/game/types.ts#L125)

## [src/game/walkers.ts](../src/game/walkers.ts)

Imports `phaser`, `./config.ts`, `./traffic.ts`, `./types.ts`

Declarations [FIRST_FRAME](../src/game/walkers.ts#L6) · [Walker](../src/game/walkers.ts#L19)

- [personFrame](../src/game/walkers.ts#L9) L9–11
- [directionOf](../src/game/walkers.ts#L13) L13–16
- [Walker.constructor](../src/game/walkers.ts#L29) L29–33
- [Walker.hearHorn](../src/game/walkers.ts#L35) L35–42
- [Walker.stepAside](../src/game/walkers.ts#L44) L44–54
- [Walker.update](../src/game/walkers.ts#L56) L56–87

## [src/main.ts](../src/main.ts)

Imports `./style.css`, `./game/bridge.ts`, `./game/createGame.ts`, `./game/save.ts`, `./ui/hud.ts`

Declarations [bridge](../src/main.ts#L7) · [hudRoot](../src/main.ts#L8)

## [src/story/delhi.ink](../src/story/delhi.ink)

106 dialogue knots in source order

[alarm_start](../src/story/delhi.ink#L4) · [alarm_again](../src/story/delhi.ink#L8) · [alarm_snooze](../src/story/delhi.ink#L12) · [alarm_wake](../src/story/delhi.ink#L16) · [nap_start](../src/story/delhi.ink#L20) · [nap_end](../src/story/delhi.ink#L24) · [room_door_open](../src/story/delhi.ink#L28) · [room_door_close](../src/story/delhi.ink#L32) · [main_gate_open](../src/story/delhi.ink#L36) · [main_gate_close](../src/story/delhi.ink#L40) · [light_on](../src/story/delhi.ink#L44) · [light_off](../src/story/delhi.ink#L48) · [fan_on](../src/story/delhi.ink#L52) · [fan_off](../src/story/delhi.ink#L56) · [phone](../src/story/delhi.ink#L60) · [bucket](../src/story/delhi.ink#L64) · [stairs](../src/story/delhi.ink#L68) · [water_drum](../src/story/delhi.ink#L72) · [shoe_rack](../src/story/delhi.ink#L76) · [neighbor_door](../src/story/delhi.ink#L80) · [sleep_start](../src/story/delhi.ink#L84) · [calendar](../src/story/delhi.ink#L88) · [stray_dog](../src/story/delhi.ink#L92) · [purifier_on](../src/story/delhi.ink#L96) · [purifier_off](../src/story/delhi.ink#L100) · [curtains_open](../src/story/delhi.ink#L104) · [curtains_close](../src/story/delhi.ink#L108) · [curtains_night](../src/story/delhi.ink#L112) · [no_power](../src/story/delhi.ink#L116) · [power_cut](../src/story/delhi.ink#L120) · [power_back](../src/story/delhi.ink#L124) · [wear](../src/story/delhi.ink#L128) · [cook_start](../src/story/delhi.ink#L132) · [cook_done](../src/story/delhi.ink#L136) · [gas_filled](../src/story/delhi.ink#L140) · [bought_tea](../src/story/delhi.ink#L144) · [bought_groceries](../src/story/delhi.ink#L148) · [bought_samosa](../src/story/delhi.ink#L152) · [tea_made](../src/story/delhi.ink#L156) · [clinic](../src/story/delhi.ink#L160) · [clinic_closed](../src/story/delhi.ink#L164) · [helmet_ask](../src/story/delhi.ink#L168) · [scooter_on](../src/story/delhi.ink#L172) · [scooter_off](../src/story/delhi.ink#L176) · [scooter_dead](../src/story/delhi.ink#L180) · [too_fast](../src/story/delhi.ink#L184) · [kick_failed](../src/story/delhi.ink#L188) · [kick_failed_again](../src/story/delhi.ink#L192) · [kick_first](../src/story/delhi.ink#L196) · [kick_started](../src/story/delhi.ink#L200) · [kick_finally](../src/story/delhi.ink#L204) · [pothole](../src/story/delhi.ink#L208) · [bump](../src/story/delhi.ink#L212) · [petrol_empty](../src/story/delhi.ink#L216) · [push_start](../src/story/delhi.ink#L220) · [petrol_filled](../src/story/delhi.ink#L224) · [petrol_some](../src/story/delhi.ink#L228) · [petrol_walk](../src/story/delhi.ink#L232) · [police_stop](../src/story/delhi.ink#L236) · [police_bribe](../src/story/delhi.ink#L240) · [police_challan](../src/story/delhi.ink#L244) · [salon](../src/story/delhi.ink#L248) · [mobile_shop](../src/story/delhi.ink#L252) · [tailor](../src/story/delhi.ink#L256) · [shop_closed](../src/story/delhi.ink#L260) · [low_health](../src/story/delhi.ink#L264) · [collapse](../src/story/delhi.ink#L268) · [door_blocked](../src/story/delhi.ink#L272) · [rent_paid](../src/story/delhi.ink#L276) · [bill_paid](../src/story/delhi.ink#L280) · [sunday](../src/story/delhi.ink#L284) · [office_closed](../src/story/delhi.ink#L288) · [office_hello](../src/story/delhi.ink#L292) · [work_start](../src/story/delhi.ink#L296) · [work_stop](../src/story/delhi.ink#L300) · [work_done](../src/story/delhi.ink#L304) · [work_closed](../src/story/delhi.ink#L308) · [coffee](../src/story/delhi.ink#L312) · [meeting](../src/story/delhi.ink#L316) · [whiteboard](../src/story/delhi.ink#L320) · [reception](../src/story/delhi.ink#L324) · [boss_hello](../src/story/delhi.ink#L328) · [boss_late](../src/story/delhi.ink#L332) · [boss_outfit](../src/story/delhi.ink#L336) · [boss_praise](../src/story/delhi.ink#L340) · [priya](../src/story/delhi.ink#L344) · [rohit](../src/story/delhi.ink#L348) · [neha](../src/story/delhi.ink#L352) · [imran](../src/story/delhi.ink#L356) · [kavya](../src/story/delhi.ink#L360) · [uncle](../src/story/delhi.ink#L364) · [trash](../src/story/delhi.ink#L368) · [cow](../src/story/delhi.ink#L372) · [bull](../src/story/delhi.ink#L376) · [bought_checkup](../src/story/delhi.ink#L380) · [bought_pressing](../src/story/delhi.ink#L384) · [bought_haircut](../src/story/delhi.ink#L388) · [bought_delivery](../src/story/delhi.ink#L392) · [fracture](../src/story/delhi.ink#L396) · [cracked](../src/story/delhi.ink#L400) · [bought_screen](../src/story/delhi.ink#L404) · [bought_mirror](../src/story/delhi.ink#L408) · [bought_cast](../src/story/delhi.ink#L412) · [bought_medicine](../src/story/delhi.ink#L416) · [presentation](../src/story/delhi.ink#L420) · [errand](../src/story/delhi.ink#L424)

## [src/story/ink.d.ts](../src/story/ink.d.ts)

Declarations [`*.ink`](../src/story/ink.d.ts#L1) · [storyJson](../src/story/ink.d.ts#L2)

## [src/style.css](../src/style.css)

[@theme](../src/style.css#L3) · [html, body](../src/style.css#L11) · [#game-stage canvas](../src/style.css#L16) · [@utility outlined](../src/style.css#L21) · [.hud-panel](../src/style.css#L29) · [[data-hud="air"]](../src/style.css#L33) · [[data-hud="status"]](../src/style.css#L34) · [.hud-header](../src/style.css#L36) · [.hud-info](../src/style.css#L40) · [.dial](../src/style.css#L44) · [.dial::before](../src/style.css#L52) · [.dial i](../src/style.css#L60) · [.dial i:last-child](../src/style.css#L70) · [@media (max-width: 440px)](../src/style.css#L75)

## [src/ui/hud.ts](../src/ui/hud.ts)

Imports `../game/art/lockup.ts`, `../game/incidents.ts`, `../game/bridge.ts`, `../game/art/icons.ts`, `../game/art/pix.ts`, `../game/simulation.ts`, `../game/finance.ts`, `../game/config.ts`, `../game/types.ts`

Declarations [MOODS](../src/ui/hud.ts#L17) · [BAR](../src/ui/hud.ts#L30) · [BUTTON](../src/ui/hud.ts#L31) · [KEY](../src/ui/hud.ts#L32) · [HUD_HTML](../src/ui/hud.ts#L34) · [Hud](../src/ui/hud.ts#L129)

- [statColor](../src/ui/hud.ts#L11) L11–15
- [iconUrl](../src/ui/hud.ts#L20) L20–28
- [Hud.constructor](../src/ui/hud.ts#L137) L137–143
- [Hud.el](../src/ui/hud.ts#L145) L145–147
- [Hud.renderOptions](../src/ui/hud.ts#L149) L149–170
- [Hud.renderSettings](../src/ui/hud.ts#L172) L172–175
- [Hud.renderBank](../src/ui/hud.ts#L177) L177–201
- [Hud.renderStats](../src/ui/hud.ts#L203) L203–226
- [Hud.renderAttendance](../src/ui/hud.ts#L228) L228–237
- [Hud.renderHealth](../src/ui/hud.ts#L239) L239–248
- [Hud.renderConsequences](../src/ui/hud.ts#L250) L250–259
- [Hud.renderPopup](../src/ui/hud.ts#L261) L261–283
- [Hud.renderEnvironment](../src/ui/hud.ts#L285) L285–293
- [Hud.render](../src/ui/hud.ts#L295) L295–321
- [Hud.place](../src/ui/hud.ts#L324) L324–355
- [Hud.place.besideAt](../src/ui/hud.ts#L337) L337–337
- [Hud.popupCeiling](../src/ui/hud.ts#L357) L357–361
- [Hud.placeVertical](../src/ui/hud.ts#L363) L363–381
- [Hud.onClick](../src/ui/hud.ts#L383) L383–414
- [Hud.onSettingsClose](../src/ui/hud.ts#L416) L416–421
- [Hud.onKeyDown](../src/ui/hud.ts#L424) L424–427
- [Hud.mount](../src/ui/hud.ts#L429) L429–444
- [mountHud](../src/ui/hud.ts#L447) L447–449

## [Tiled map](../public/maps/delhi.json)

138 × 30 tiles at 16 × 16 pixels using [tiles.png](../public/maps/tiles.png). Objects below use Tiled coordinates in pixels.

ground contains 4140 tile entries.

### walls (105)

| ID | Object | x, y | Width × height |
|---|---|---|---|
| 1 | room-north | 0, 0 | 192 × 96 |
| 2 | home-west | 0, 96 | 32 × 208 |
| 3 | room-east | 176, 96 | 16 × 64 |
| 4 | other-rooms | 192, 0 | 80 × 208 |
| 5 | room-south | 32, 160 | 63 × 48 |
| 6 | room-south | 113, 160 | 79 × 48 |
| 7 | corridor-east | 256, 208 | 16 × 48 |
| 8 | home-front | 32, 256 | 95 × 48 |
| 9 | home-front | 145, 256 | 127 × 48 |
| 10 | shops | 272, 48 | 80 × 256 |
| 11 | alley-back | 352, 48 | 32 × 218 |
| 12 | shops | 384, 48 | 176 × 256 |
| 13 | alley-back | 560, 48 | 32 × 218 |
| 14 | shops | 592, 48 | 192 × 256 |
| 15 | park-back | 784, 48 | 176 × 150 |
| 16 | pump-back | 960, 48 | 208 × 184 |
| 17 | shops | 1168, 48 | 176 × 256 |
| 18 | alley-back | 1344, 48 | 32 × 218 |
| 19 | shops | 1376, 48 | 192 × 256 |
| 20 | plaza-back | 1568, 48 | 208 × 160 |
| 21 | office-north | 1776, 0 | 384 × 112 |
| 22 | office-west | 1776, 112 | 16 × 192 |
| 23 | office-east | 2144, 112 | 16 × 192 |
| 24 | office-front | 1792, 256 | 90 × 48 |
| 25 | office-front | 1910, 256 | 234 × 48 |
| 26 | alley-back | 2160, 48 | 48 × 160 |
| 27 | street-south | 0, 448 | 2208 × 32 |
| 28 | cabin-side | 2076, 112 | 5 × 60 |
| 29 | cabin-front | 2104, 164 | 40 × 8 |
| 40 | bed | 36, 99 | 16 × 30 |
| 42 | side-table | 56, 98 | 8 × 9 |
| 45 | kitchen | 123, 98 | 30 × 12 |
| 47 | cylinder | 116.5, 103 | 5 × 5 |
| 49 | wardrobe | 155, 98 | 20 × 13 |
| 51 | purifier | 165.5, 130 | 7 × 6 |
| 55 | bucket | 36, 149 | 6 × 5 |
| 74 | drum | 36, 244 | 8 × 6 |
| 76 | shoe-rack | 74.5, 211 | 11 × 6 |
| 102 | power-pole | 375, 313 | 6 × 5 |
| 104 | power-pole | 785, 313 | 6 × 5 |
| 106 | power-pole | 1159, 313 | 6 × 5 |
| 108 | power-pole | 1571, 313 | 6 × 5 |
| 110 | street-light | 243, 316 | 6 × 4 |
| 112 | street-light | 583, 316 | 6 × 4 |
| 114 | street-light | 945, 316 | 6 × 4 |
| 116 | street-light | 1357, 316 | 6 × 4 |
| 118 | street-light | 1761, 316 | 6 × 4 |
| 120 | street-light | 2147, 316 | 6 × 4 |
| 122 | trash-heap | 561, 290 | 30 × 10 |
| 124 | trash-heap | 1345, 288 | 30 × 10 |
| 126 | trash-heap | 993, 436 | 34 × 10 |
| 128 | trash-heap | 313, 436 | 34 × 10 |
| 130 | trash-bin | 358, 308 | 8 × 6 |
| 132 | trash-bin | 690, 308 | 8 × 6 |
| 134 | trash-bin | 1136, 308 | 8 × 6 |
| 136 | trash-bin | 1696, 308 | 8 × 6 |
| 138 | tea-stall | 756, 320 | 28 × 8 |
| 140 | veg-cart | 1278, 315 | 24 × 7 |
| 142 | cow | 609, 433 | 22 × 7 |
| 144 | cow | 949, 317 | 22 × 7 |
| 146 | dog | 284, 312 | 12 × 4 |
| 148 | dog | 1464, 314 | 12 × 4 |
| 150 | auto | 504, 431 | 32 × 7 |
| 152 | car | 1216, 433 | 48 × 7 |
| 154 | car | 1616, 433 | 48 × 7 |
| 156 | auto | 1424, 433 | 32 × 7 |
| 158 | tree | 802, 247 | 8 × 5 |
| 160 | tree | 854, 231 | 8 × 5 |
| 162 | tree | 908, 245 | 8 × 5 |
| 164 | tree | 1586, 239 | 8 × 5 |
| 166 | tree | 1736, 235 | 8 × 5 |
| 168 | tree | 2182, 257 | 8 × 5 |
| 170 | bush | 821, 288 | 22 × 8 |
| 172 | bush | 873, 290 | 22 × 8 |
| 174 | bush | 929, 288 | 22 × 8 |
| 176 | bush | 1569, 292 | 22 × 8 |
| 178 | bush | 2165, 292 | 22 × 8 |
| 200 | bench | 848, 271 | 20 × 5 |
| 202 | bench | 1680, 257 | 20 × 5 |
| 204 | bus-stop | 1616, 303 | 48 × 5 |
| 206 | canopy-post | 995, 288 | 8 × 8 |
| 207 | canopy-post | 1127, 288 | 8 × 8 |
| 209 | petrol-pump | 1034.5, 278 | 11 × 6 |
| 211 | petrol-pump | 1084.5, 278 | 11 × 6 |
| 219 | cone | 701.5, 377 | 5 × 3 |
| 221 | planter | 1840, 310 | 20 × 6 |
| 223 | planter | 1932, 310 | 20 × 6 |
| 246 | reception-desk | 1824, 140 | 32 × 10 |
| 248 | plant | 1798, 123 | 8 × 5 |
| 250 | sofa | 1799.5, 213 | 25 × 9 |
| 252 | coffee-table | 1806, 236 | 12 × 4 |
| 254 | plant | 1836, 221 | 8 × 5 |
| 256 | water-cooler | 1895.5, 117 | 5 × 5 |
| 258 | pantry | 1907, 114 | 34 × 10 |
| 261 | cubicle | 1951, 142 | 26 × 12 |
| 263 | cubicle | 1987, 142 | 26 × 12 |
| 265 | cubicle | 2023, 142 | 26 × 12 |
| 267 | cubicle | 1951, 200 | 26 × 12 |
| 269 | cubicle | 1987, 200 | 26 × 12 |
| 271 | cubicle | 2023, 200 | 26 × 12 |
| 275 | boss-desk | 2101, 134 | 26 × 8 |
| 277 | plant | 2132, 155 | 8 × 5 |
| 284 | meeting-table | 2089, 210 | 42 × 16 |
| 286 | plant | 2132, 245 | 8 × 5 |
| 288 | plant | 1946, 117 | 8 × 5 |

### interactables (41)

| ID | Object | x, y | Width × height |
|---|---|---|---|
| 57 | bed | 56, 124 | 0 × 0 |
| 58 | phone | 60, 112 | 0 × 0 |
| 59 | window | 105, 104 | 0 × 0 |
| 60 | calendar | 83, 102 | 0 × 0 |
| 61 | light_switch | 68, 102 | 0 × 0 |
| 62 | fan_switch | 75, 102 | 0 × 0 |
| 63 | stove | 138, 116 | 0 × 0 |
| 64 | wardrobe | 165, 117 | 0 × 0 |
| 65 | purifier | 164, 139 | 0 × 0 |
| 66 | bucket | 43, 150 | 0 × 0 |
| 67 | room_door | 104, 166 | 0 × 0 |
| 68 | room_door | 104, 214 | 0 × 0 |
| 78 | stairs | 56, 214 | 0 × 0 |
| 79 | neighbor_door | 190, 214 | 0 × 0 |
| 80 | meter_box | 128, 214 | 0 × 0 |
| 81 | water_drum | 44, 244 | 0 × 0 |
| 82 | shoe_rack | 80, 222 | 0 × 0 |
| 83 | main_gate | 136, 250 | 0 × 0 |
| 84 | main_gate | 136, 310 | 0 × 0 |
| 225 | general_store | 426, 312 | 0 × 0 |
| 226 | chai_tapri | 770, 334 | 0 × 0 |
| 227 | petrol_pump | 1064, 298 | 0 × 0 |
| 228 | salon | 508, 312 | 0 × 0 |
| 229 | mobile_shop | 628, 312 | 0 × 0 |
| 230 | sweet_shop | 724, 312 | 0 × 0 |
| 231 | tailor | 1508, 312 | 0 × 0 |
| 232 | stray_dog | 290, 322 | 0 × 0 |
| 233 | stray_dog | 1470, 324 | 0 × 0 |
| 234 | cow | 620, 440 | 0 × 0 |
| 235 | cow | 960, 328 | 0 × 0 |
| 236 | trash | 576, 308 | 0 × 0 |
| 237 | trash | 1360, 308 | 0 × 0 |
| 238 | trash | 1010, 436 | 0 × 0 |
| 239 | trash | 330, 436 | 0 × 0 |
| 240 | clinic | 1226, 312 | 0 × 0 |
| 241 | office_door | 1896, 312 | 0 × 0 |
| 289 | reception | 1840, 156 | 0 × 0 |
| 290 | coffee | 1922, 132 | 0 × 0 |
| 291 | desk | 2000, 224 | 0 × 0 |
| 292 | whiteboard | 2054, 118 | 0 × 0 |
| 293 | meeting | 2110, 232 | 0 × 0 |

### props (148)

| ID | Object | x, y | Width × height |
|---|---|---|---|
| 30 | window-view | 105, 87 | 0 × 0 |
| 31 | window-frame | 105, 89 | 0 × 0 |
| 32 | curtains | 105, 91 | 0 × 0 |
| 33 | poster | 42, 85 | 0 × 0 |
| 34 | calendar | 82, 83 | 0 × 0 |
| 35 | tubelight | 60, 72 | 0 × 0 |
| 36 | switch | 68, 85 | 0 × 0 |
| 37 | switch | 74, 85 | 0 × 0 |
| 38 | shelf | 136, 82 | 0 × 0 |
| 39 | bed | 44, 129 | 0 × 0 |
| 41 | side-table | 60, 107 | 0 × 0 |
| 43 | phone | 60, 101 | 0 × 0 |
| 44 | kitchen | 138, 110 | 0 × 0 |
| 46 | cylinder | 119, 108 | 0 × 0 |
| 48 | wardrobe | 165, 111 | 0 × 0 |
| 50 | purifier | 169, 136 | 0 × 0 |
| 52 | rug | 112, 142 | 0 × 0 |
| 53 | slippers | 60, 130 | 0 × 0 |
| 54 | bucket | 39, 154 | 0 × 0 |
| 56 | door-room | 104, 208 | 0 × 0 |
| 69 | stairs-door | 56, 208 | 0 × 0 |
| 70 | meter | 127, 194 | 0 × 0 |
| 71 | neighbour-door | 190, 208 | 0 × 0 |
| 72 | bulb | 158, 187 | 0 × 0 |
| 73 | drum | 40, 250 | 0 × 0 |
| 75 | shoe-rack | 80, 217 | 0 × 0 |
| 77 | main-gate | 136, 304 | 0 × 0 |
| 85 | water-tank | 208, 40 | 0 × 0 |
| 86 | water-tank | 228, 40 | 0 × 0 |
| 87 | water-tank | 250, 70 | 0 × 0 |
| 88 | water-tank | 30, 36 | 0 × 0 |
| 89 | water-tank | 1810, 46 | 0 × 0 |
| 90 | water-tank | 1830, 46 | 0 × 0 |
| 91 | water-tank | 2100, 50 | 0 × 0 |
| 92 | flats-b | 312, 304 | 0 × 0 |
| 93 | shop-general | 432, 304 | 0 × 0 |
| 94 | shop-salon | 520, 304 | 0 × 0 |
| 95 | shop-mobile | 640, 304 | 0 × 0 |
| 96 | shop-sweets | 736, 304 | 0 × 0 |
| 97 | shop-clinic | 1216, 304 | 0 × 0 |
| 98 | flats-b | 1304, 304 | 0 × 0 |
| 99 | flats-a | 1424, 304 | 0 × 0 |
| 100 | shop-tailor | 1520, 304 | 0 × 0 |
| 101 | power-pole | 378, 318 | 0 × 0 |
| 103 | power-pole | 788, 318 | 0 × 0 |
| 105 | power-pole | 1162, 318 | 0 × 0 |
| 107 | power-pole | 1574, 318 | 0 × 0 |
| 109 | street-light | 246, 320 | 0 × 0 |
| 111 | street-light | 586, 320 | 0 × 0 |
| 113 | street-light | 948, 320 | 0 × 0 |
| 115 | street-light | 1360, 320 | 0 × 0 |
| 117 | street-light | 1764, 320 | 0 × 0 |
| 119 | street-light | 2150, 320 | 0 × 0 |
| 121 | trash-heap | 576, 300 | 0 × 0 |
| 123 | trash-heap | 1360, 298 | 0 × 0 |
| 125 | trash-heap | 1010, 446 | 0 × 0 |
| 127 | trash-heap | 330, 446 | 0 × 0 |
| 129 | trash-bin | 362, 314 | 0 × 0 |
| 131 | trash-bin | 694, 314 | 0 × 0 |
| 133 | trash-bin | 1140, 314 | 0 × 0 |
| 135 | trash-bin | 1700, 314 | 0 × 0 |
| 137 | tea-stall | 770, 328 | 0 × 0 |
| 139 | veg-cart | 1290, 322 | 0 × 0 |
| 141 | cow | 620, 440 | 0 × 0 |
| 143 | cow | 960, 324 | 0 × 0 |
| 145 | dog | 290, 316 | 0 × 0 |
| 147 | dog | 1470, 318 | 0 × 0 |
| 149 | auto | 520, 438 | 0 × 0 |
| 151 | car | 1240, 440 | 0 × 0 |
| 153 | car | 1640, 440 | 0 × 0 |
| 155 | auto | 1440, 440 | 0 × 0 |
| 157 | tree | 806, 252 | 0 × 0 |
| 159 | tree | 858, 236 | 0 × 0 |
| 161 | tree | 912, 250 | 0 × 0 |
| 163 | tree | 1590, 244 | 0 × 0 |
| 165 | tree | 1740, 240 | 0 × 0 |
| 167 | tree | 2186, 262 | 0 × 0 |
| 169 | bush | 832, 296 | 0 × 0 |
| 171 | bush | 884, 298 | 0 × 0 |
| 173 | bush | 940, 296 | 0 × 0 |
| 175 | bush | 1580, 300 | 0 × 0 |
| 177 | bush | 2176, 300 | 0 × 0 |
| 179 | bush | 40, 476 | 0 × 0 |
| 180 | bush | 160, 476 | 0 × 0 |
| 181 | bush | 280, 476 | 0 × 0 |
| 182 | bush | 400, 476 | 0 × 0 |
| 183 | bush | 480, 476 | 0 × 0 |
| 184 | bush | 600, 476 | 0 × 0 |
| 185 | bush | 720, 476 | 0 × 0 |
| 186 | bush | 840, 476 | 0 × 0 |
| 187 | bush | 920, 476 | 0 × 0 |
| 188 | bush | 1040, 476 | 0 × 0 |
| 189 | bush | 1160, 476 | 0 × 0 |
| 190 | bush | 1280, 476 | 0 × 0 |
| 191 | bush | 1360, 476 | 0 × 0 |
| 192 | bush | 1480, 476 | 0 × 0 |
| 193 | bush | 1600, 476 | 0 × 0 |
| 194 | bush | 1720, 476 | 0 × 0 |
| 195 | bush | 1800, 476 | 0 × 0 |
| 196 | bush | 1920, 476 | 0 × 0 |
| 197 | bush | 2040, 476 | 0 × 0 |
| 198 | bush | 2160, 476 | 0 × 0 |
| 199 | bench | 858, 276 | 0 × 0 |
| 201 | bench | 1690, 262 | 0 × 0 |
| 203 | bus-stop | 1640, 308 | 0 × 0 |
| 205 | petrol-canopy | 1064, 296 | 0 × 0 |
| 208 | petrol-pump | 1040, 284 | 0 × 0 |
| 210 | petrol-pump | 1090, 284 | 0 × 0 |
| 212 | puddle | 470, 372 | 0 × 0 |
| 213 | pothole | 690, 374 | 0 × 0 |
| 214 | manhole | 880, 360 | 0 × 0 |
| 215 | puddle | 1330, 406 | 0 × 0 |
| 216 | pothole | 1180, 352 | 0 × 0 |
| 217 | manhole | 1560, 392 | 0 × 0 |
| 218 | cone | 704, 380 | 0 × 0 |
| 220 | planter | 1850, 316 | 0 × 0 |
| 222 | planter | 1942, 316 | 0 × 0 |
| 224 | skyline-sign | 2010, 292 | 0 × 0 |
| 242 | skyline-sign | 1840, 102 | 0 × 0 |
| 243 | office-window | 1962, 107 | 0 × 0 |
| 244 | office-window | 2008, 107 | 0 × 0 |
| 245 | reception-desk | 1840, 150 | 0 × 0 |
| 247 | plant | 1802, 128 | 0 × 0 |
| 249 | sofa | 1812, 222 | 0 × 0 |
| 251 | coffee-table | 1812, 240 | 0 × 0 |
| 253 | plant | 1840, 226 | 0 × 0 |
| 255 | water-cooler | 1898, 122 | 0 × 0 |
| 257 | pantry | 1924, 124 | 0 × 0 |
| 259 | glass-door | 1896, 304 | 0 × 0 |
| 260 | cubicle | 1964, 154 | 0 × 0 |
| 262 | cubicle | 2000, 154 | 0 × 0 |
| 264 | cubicle | 2036, 154 | 0 × 0 |
| 266 | cubicle | 1964, 212 | 0 × 0 |
| 268 | cubicle | 2000, 212 | 0 × 0 |
| 270 | cubicle | 2036, 212 | 0 × 0 |
| 272 | name-plate | 2000, 187 | 0 × 0 |
| 273 | boss-rug | 2113, 154 | 0 × 0 |
| 274 | boss-desk | 2114, 142 | 0 × 0 |
| 276 | plant | 2136, 160 | 0 × 0 |
| 278 | painting | 2134, 100 | 0 × 0 |
| 279 | office-window | 2102, 107 | 0 × 0 |
| 280 | whiteboard | 2054, 103 | 0 × 0 |
| 281 | glass-front | 2124, 172 | 0 × 0 |
| 282 | glass-side | 2078, 172 | 0 × 0 |
| 283 | meeting-table | 2110, 226 | 0 × 0 |
| 285 | plant | 2136, 250 | 0 × 0 |
| 287 | plant | 1950, 122 | 0 × 0 |
| 308 | chair | 2000, 222 | 0 × 0 |

### people (14)

| ID | Object | x, y | Width × height |
|---|---|---|---|
| 294 | aunty | 228, 228 | 0 × 0 |
| 295 | vendor | 744, 322 | 0 × 0 |
| 296 | attendant | 1064, 280 | 0 × 0 |
| 297 | uncle | 200, 430 | 0 × 0 |
| 298 | worker | 800, 334 | 0 × 0 |
| 299 | lady | 1700, 428 | 0 × 0 |
| 300 | student | 1900, 332 | 0 × 0 |
| 301 | receptionist | 1836, 136 | 0 × 0 |
| 302 | priya | 1964, 162 | 0 × 0 |
| 303 | rohit | 2000, 162 | 0 × 0 |
| 304 | neha | 2036, 162 | 0 × 0 |
| 305 | imran | 1964, 220 | 0 × 0 |
| 306 | kavya | 2036, 220 | 0 × 0 |
| 307 | boss | 2098, 156 | 0 × 0 |

## Sound files

[alarm.wav](../public/sounds/alarm.wav) · [cash.wav](../public/sounds/cash.wav) · [cooking.wav](../public/sounds/cooking.wav) · [door-close.wav](../public/sounds/door-close.wav) · [door-open.wav](../public/sounds/door-open.wav) · [engine-start.wav](../public/sounds/engine-start.wav) · [engine.wav](../public/sounds/engine.wav) · [fan.wav](../public/sounds/fan.wav) · [honk.wav](../public/sounds/honk.wav) · [kick.wav](../public/sounds/kick.wav) · [purifier.wav](../public/sounds/purifier.wav) · [snooze.wav](../public/sounds/snooze.wav) · [step-corridor.wav](../public/sounds/step-corridor.wav) · [step-office.wav](../public/sounds/step-office.wav) · [step-room.wav](../public/sounds/step-room.wav) · [step-street.wav](../public/sounds/step-street.wav) · [switch.wav](../public/sounds/switch.wav) · [thud.wav](../public/sounds/thud.wav) · [typing.wav](../public/sounds/typing.wav) · [wake.wav](../public/sounds/wake.wav) · [whistle.wav](../public/sounds/whistle.wav)

## Generated assets

Dimensions are pixels per frame. The last column counts horizontal frames.

### [people](../src/game/art/people.ts)

| Key | Size | Frames |
|---|---|---|
| aman-casual | 16 × 24 | 14 |
| ride-casual | 28 × 28 | 4 |
| ride-casual-bare | 28 × 28 | 4 |
| push-casual | 38 × 28 | 2 |
| aman-formal | 16 × 24 | 14 |
| ride-formal | 28 × 28 | 4 |
| ride-formal-bare | 28 × 28 | 4 |
| push-formal | 38 × 28 | 2 |
| aman-kurta | 16 × 24 | 14 |
| ride-kurta | 28 × 28 | 4 |
| ride-kurta-bare | 28 × 28 | 4 |
| push-kurta | 38 × 28 | 2 |
| aman-hoodie | 16 × 24 | 14 |
| ride-hoodie | 28 × 28 | 4 |
| ride-hoodie-bare | 28 × 28 | 4 |
| push-hoodie | 38 × 28 | 2 |
| person-boss | 16 × 24 | 14 |
| person-priya | 16 × 24 | 14 |
| person-rohit | 16 × 24 | 14 |
| person-neha | 16 × 24 | 14 |
| person-imran | 16 × 24 | 14 |
| person-kavya | 16 × 24 | 14 |
| person-uncle | 16 × 24 | 14 |
| person-aunty | 16 × 24 | 14 |
| person-worker | 16 × 24 | 14 |
| person-lady | 16 × 24 | 14 |
| person-student | 16 × 24 | 14 |
| person-receptionist | 16 × 24 | 14 |
| person-vendor | 16 × 24 | 14 |
| person-police | 16 × 24 | 14 |
| person-attendant | 16 × 24 | 14 |

### [home](../src/game/art/home.ts)

| Key | Size | Frames |
|---|---|---|
| door-room | 32 × 48 | 2 |
| main-gate | 32 × 48 | 2 |
| neighbour-door | 16 × 29 | 1 |
| window-view | 28 × 14 | 1 |
| window-frame | 30 × 18 | 1 |
| curtains | 36 × 21 | 2 |
| bed | 18 × 32 | 2 |
| side-table | 10 × 11 | 1 |
| phone | 5 × 6 | 2 |
| wardrobe | 32 × 30 | 2 |
| kitchen | 32 × 21 | 1 |
| flame | 5 × 3 | 2 |
| pot | 8 × 6 | 1 |
| cylinder | 7 × 11 | 1 |
| purifier | 9 × 12 | 2 |
| fan | 19 × 19 | 1 |
| tubelight | 18 × 3 | 2 |
| switch | 3 × 4 | 2 |
| calendar | 6 × 8 | 1 |
| poster | 9 × 13 | 1 |
| rug | 30 × 18 | 1 |
| bucket | 7 × 8 | 1 |
| slippers | 5 × 4 | 1 |
| shelf | 17 × 9 | 1 |
| shoe-rack | 13 × 12 | 1 |
| drum | 10 × 15 | 1 |
| meter | 5 × 7 | 2 |
| stairs-door | 16 × 29 | 1 |
| bulb | 3 × 7 | 1 |
| water-tank | 17 × 19 | 1 |

### [street](../src/game/art/street.ts)

| Key | Size | Frames |
|---|---|---|
| scooter | 26 × 17 | 1 |
| tea-stall | 34 × 33 | 1 |
| petrol-canopy | 170 × 74 | 1 |
| petrol-pump | 14 × 23 | 1 |
| auto | 37 × 25 | 2 |
| car | 52 × 22 | 1 |
| veg-cart | 28 × 20 | 1 |
| tree | 46 × 62 | 1 |
| bush | 26 × 18 | 1 |
| bench | 22 × 12 | 1 |
| street-light | 24 × 74 | 1 |
| power-pole | 26 × 96 | 1 |
| bull | 37 × 26 | 2 |
| cow | 31 × 21 | 2 |
| dog | 16 × 9 | 2 |
| trash-heap | 44 × 22 | 1 |
| trash-bin | 11 × 15 | 1 |
| litter | 4 × 3 | 6 |
| puddle | 28 × 9 | 1 |
| pothole | 22 × 8 | 1 |
| manhole | 11 × 7 | 1 |
| bus-stop | 54 × 36 | 1 |
| cone | 7 × 10 | 1 |

### [shops](../src/game/art/shops.ts)

| Key | Size | Frames |
|---|---|---|
| mechanic | 68 × 46 | 1 |
| shop-general | 96 × 158 | 1 |
| shop-general-shut | 96 × 158 | 1 |
| shop-salon | 80 × 158 | 1 |
| shop-salon-shut | 80 × 158 | 1 |
| shop-mobile | 96 × 200 | 1 |
| shop-mobile-shut | 96 × 200 | 1 |
| shop-sweets | 96 × 158 | 1 |
| shop-sweets-shut | 96 × 158 | 1 |
| shop-clinic | 96 × 158 | 1 |
| shop-clinic-shut | 96 × 158 | 1 |
| shop-tailor | 96 × 158 | 1 |
| shop-tailor-shut | 96 × 158 | 1 |
| flats-a | 96 × 200 | 1 |
| flats-b | 80 × 158 | 1 |

### [office](../src/game/art/office.ts)

| Key | Size | Frames |
|---|---|---|
| glass-door | 48 × 48 | 2 |
| skyline-sign | 84 × 14 | 1 |
| office-window | 40 × 24 | 1 |
| cubicle | 28 × 25 | 2 |
| chair | 10 × 12 | 1 |
| name-plate | 17 × 7 | 1 |
| reception-desk | 36 × 19 | 1 |
| boss-desk | 28 × 18 | 1 |
| sofa | 29 × 15 | 1 |
| coffee-table | 17 × 11 | 1 |
| plant | 16 × 22 | 1 |
| water-cooler | 7 × 19 | 1 |
| pantry | 36 × 23 | 1 |
| meeting-table | 44 × 27 | 1 |
| whiteboard | 23 × 14 | 1 |
| painting | 16 × 12 | 1 |
| glass-front | 40 × 30 | 1 |
| glass-side | 3 × 60 | 1 |
| boss-rug | 44 × 22 | 1 |
| planter | 22 × 14 | 1 |

[Choice icons](../src/game/art/icons.ts) include tea, noodles, dal_rice, samosa, groceries, gas, petrol, power, cash, challan, helmet, hair, boot, walk, sun, snooze, no, casual, formal, kurta, hoodie.

[Other canvas textures](../src/game/textures.ts) include surfaces, sunlight, shadow, glow and smog. [Lockup](../src/game/art/lockup.ts) draws the custody illustration for the HUD.
