const CASE_DATA = {
    case1: {
        id: 'case1',
        title: '海运靠港断电危机',
        shortTitle: '靠港断电',
        icon: '🚢',
        difficulty: 'medium',
        scenario: '海运',
        scenarioType: 'type-sea',
        description: '一批进口冷冻水产品集装箱在目的港靠岸后，等待陆运接驳期间出现断电。箱温缓慢上升，需判断断电原因并协调场站恢复供电。',
        fullDescription: '40尺冷藏集装箱（箱号：CBHU1234567）装载冷冻金枪鱼，设定温度-22°C。船舶已靠港2小时，计划18:00安排集疏港陆运。当前供风温度已偏离设定值，需要调度员综合判断并采取正确处置措施。',
        duration: 15,
        cargo: '冷冻金枪鱼（价值约¥180万）',
        containerNo: 'CBHU1234567',
        setPoint: -22,
        alarmHigh: -18,
        alarmLow: -26,
        humidity: 75,
        route: {
            checkpoints: [
                { name: '装货港：横滨', time: '06-20 08:00', x: 50, y: 100, completed: true },
                { name: '海上航行', time: '06-20 14:00', x: 150, y: 80, completed: true },
                { name: '海上航行', time: '06-21 02:00', x: 250, y: 90, completed: true },
                { name: '目的港：上海外高桥', time: '06-21 08:30', x: 350, y: 110, completed: false },
                { name: '等待陆运接驳', time: '06-21 10:30', x: 420, y: 130, completed: false }
            ]
        },
        initialDoorLogs: [
            { time: '06-20 07:45', event: '关门上锁，铅封号：SH-YH-8821', type: 'close' },
            { time: '06-20 22:30', event: '中途检查（船员例行）', type: 'open' },
            { time: '06-20 22:42', event: '检查完成，关闭箱门', type: 'close' }
        ],
        events: [
            {
                time: 0,
                type: 'info',
                title: '船舶靠港通知',
                content: '箱号CBHU1234567所在船舶已于08:30靠泊上海外高桥2期码头。预计2小时后开始卸船作业。',
                tempEffect: 0,
                clueId: 'clue1'
            },
            {
                time: 1,
                type: 'info',
                title: '卸船作业开始',
                content: '码头通知：本箱已安排在第一批卸船清单中，预计11:00前可运至堆场。',
                tempEffect: 0,
                clueId: null
            },
            {
                time: 3,
                type: 'warning',
                title: '供风温度轻微波动',
                content: '监测到供风温度从-22.1°C升至-21.5°C，回风温度-20.8°C。波动在正常范围内，建议持续关注。',
                tempEffect: 0.6,
                clueId: 'clue2'
            },
            {
                time: 5,
                type: 'warning',
                title: '箱温上升趋势确认',
                content: '近10分钟供风温度持续上升，已达-19.8°C。回风温度-18.5°C，接近高报阈值。',
                tempEffect: 1.5,
                clueId: 'clue3',
                suggestActionTime: 5
            },
            {
                time: 6,
                type: 'danger',
                title: '设备供电状态异常',
                content: '机组运行状态变为"待机"，电源指示灯显示为"外接电源未连接"。疑似靠港后切换岸电失败或船舶断电。',
                tempEffect: 0,
                clueId: 'clue4',
                suggestActionTime: 6
            },
            {
                time: 8,
                type: 'danger',
                title: '温度超限报警',
                content: '⚠️ 供风温度-17.2°C已超过高报警阈值（-18°C）！回风温度-15.9°C。冷藏机组停止运行，冷量持续流失中。',
                tempEffect: 2.0,
                clueId: 'clue5',
                suggestActionTime: 8
            },
            {
                time: 10,
                type: 'info',
                title: '码头堆场位置确认',
                content: '码头系统显示本箱已卸入冷藏箱专用堆场A区-12号位，场站操作人员正在为后续到港箱安排通电。',
                tempEffect: 0,
                clueId: 'clue6'
            },
            {
                time: 12,
                type: 'warning',
                title: '司机来电询问提货',
                content: '预约集卡司机来电：已到达码头闸口，询问是否可以提箱前往苏州冷库。',
                tempEffect: 0,
                clueId: 'clue7'
            },
            {
                time: 14,
                type: 'danger',
                title: '温度持续攀升',
                content: '供风温度-13.5°C，回风温度-11.8°C。箱内金枪鱼表层温度预计已达-10°C以上，超过品质安全临界值。',
                tempEffect: 2.5,
                clueId: 'clue8',
                suggestActionTime: 14
            }
        ],
        clues: [
            {
                id: 'clue1',
                title: '靠港时间节点',
                icon: '⏰',
                description: '船舶靠港后冷藏箱会从船舶供电切换到码头岸电或柴油发电机，切换期间容易出现断电。',
                hint: '靠港后30-60分钟是供电切换的高风险期，应主动与场站确认供电状态。'
            },
            {
                id: 'clue2',
                title: '早期温度波动信号',
                icon: '📈',
                description: '温度从稳定的-22°C左右开始小幅上升，这是冷量流失的早期征兆。',
                hint: '稳定运行的冷藏箱温度波动应在±0.5°C以内，超过1°C的持续上升需引起警觉。'
            },
            {
                id: 'clue3',
                title: '升温趋势加速',
                icon: '🔥',
                description: '10分钟内温度上升超过1.5°C，说明冷量流失速度加快，非正常化霜周期。',
                hint: '正常化霜期间温度上升不会超过2°C，且化霜结束后温度会快速回落。持续上升说明制冷系统有问题。'
            },
            {
                id: 'clue4',
                title: '机组待机状态',
                icon: '⚡',
                description: '机组显示"待机"且电源未连接，这是最直接的断电证据，需要立即处理。',
                hint: '靠港后冷藏箱应优先确保通电，温度每升高1°C都会增加货物品质风险。'
            },
            {
                id: 'clue5',
                title: '超温报警触发',
                icon: '🚨',
                description: '温度超过-18°C报警阈值，水产品品质开始受到不可逆影响的临界点。',
                hint: '冷冻水产品-18°C是关键温度线，超过此温度会加速脂肪氧化和蛋白质变性。'
            },
            {
                id: 'clue6',
                title: '堆场位置信息',
                icon: '📍',
                description: '确认箱子已在冷藏专用堆场，说明具备通电条件，但可能需要排队或人工操作。',
                hint: '知道具体位置可以直接联系场站对应区域负责人，提高协调效率。'
            },
            {
                id: 'clue7',
                title: '司机提货冲突',
                icon: '🚛',
                description: '司机即将提货，但此时温度未达标，直接提货会在运输途中继续升温。',
                hint: '应协调司机等待通电降温至安全范围后再提箱，或安排具有制冷功能的集卡。'
            },
            {
                id: 'clue8',
                title: '温度持续恶化',
                icon: '⚠️',
                description: '温度已超过-12°C，货物表层已开始解冻，可能影响整批货物品质评级。',
                hint: '此时不仅要解决供电问题，还需通知客户并做好货损评估准备，必要时启动保险理赔流程。'
            }
        ],
        scoring: {
            clueActionMap: {
                clue1: ['mark_observe'],
                clue2: ['mark_observe'],
                clue3: ['call_driver', 'notify_station'],
                clue4: ['notify_station'],
                clue5: ['escalate'],
                clue6: ['notify_station'],
                clue7: ['call_driver'],
                clue8: ['generate_report', 'escalate']
            },
            idealActions: [
                { action: 'call_driver', eventTime: 5, idealTime: 6, window: [4, 8], weight: 15, desc: '联系船代/码头确认供电情况' },
                { action: 'notify_station', eventTime: 6, idealTime: 6, window: [5, 9], weight: 25, desc: '立即通知场站安排插电' },
                { action: 'call_driver', eventTime: 12, idealTime: 12, window: [11, 13], weight: 15, desc: '告知司机暂缓提货，待温度恢复' },
                { action: 'mark_observe', eventTime: 1, idealTime: 3, window: [1, 5], weight: 5, desc: '对早期温度波动标记观察' },
                { action: 'escalate', eventTime: 8, idealTime: 9, window: [7, 12], weight: 20, desc: '温度超限后升级通知客户' },
                { action: 'generate_report', eventTime: 14, idealTime: 14, window: [12, 16], weight: 20, desc: '记录完整事件经过并生成说明' }
            ],
            forbiddenActions: []
        },
        scripts: {
            callDriver: [
                { label: '开场', text: '您好张师傅，我是冷链调度小李，关于今天提的箱号CBHU1234567的情况跟您沟通一下。' },
                { label: '说明', text: '这个箱子目前在码头堆场A-12位，温度有点偏高，我们正在协调场站通电降温。' },
                { label: '请求', text: '想跟您商量一下，能不能先稍微等一等，大概需要1-2小时让温度降回-20°C以下再提？' },
                { label: '重要', text: '这个货是金枪鱼，如果温度不达标就上路，到时候品质出了问题咱们谁都担不起这个责任。' },
                { label: '补偿', text: '您的等待时间我们这边会跟调度申请停驶补偿，绝对不让您白等。' },
                { label: '确认', text: '好的，那我们随时保持电话联系，温度一达标我马上通知您过来提。谢谢配合！' }
            ],
            notifyStation: [
                { label: '开场', text: '您好，是外高桥场站调度室吗？我是XX冷链的调度小李，工号DL-0088。' },
                { label: '报箱号', text: '紧急情况，箱号CBHU1234567，现在在你们A区12号位置，这个箱子现在没通电！' },
                { label: '说明', text: '我们的监控显示这个箱子靠港后一直没接上岸电，机组处于待机状态，温度已经从-22°C升到-17°C了，已经超了报警阈值。' },
                { label: '要求', text: '麻烦你们立即安排电工过去检查一下，优先给这个箱子接上电源，这个是-22°C的冷冻金枪鱼，价值很高的。' },
                { label: '重要', text: '另外通电后麻烦帮我确认一下机组是否正常启动，供风温度有没有开始往下降，我这边也在监控。' },
                { label: '跟进', text: '你们预计大概多长时间能处理好？我15分钟后再跟你们确认一下进展，麻烦了！' }
            ],
            escalate: [
                { label: '开场', text: '王经理您好，我是调度小李，有个紧急的冷链异常情况向您汇报。' },
                { label: '概述', text: '箱号CBHU1234567，进口冷冻金枪鱼，今早靠港后因码头供电切换问题，断电时间约2.5小时。' },
                { label: '现状', text: '目前供风温度-15.9°C，已超过-18°C报警阈值。我们已通知场站紧急通电，预计1小时内恢复制冷。' },
                { label: '风险', text: '【注意】金枪鱼温度超过-18°C超过2小时，可能影响品质等级，存在客户拒收或降价风险。' },
                { label: '措施', text: '已采取措施：1. 场站紧急通电；2. 暂缓集卡提货；3. 持续监控温度趋势。' },
                { label: '建议', text: '建议提前通知客户方品控部门，说明情况并协商后续验货方案。如温度继续恶化，需启动保险报备流程。' },
                { label: '后续', text: '我会每30分钟向您更新一次温度和处置进展，有任何变化随时电话联系。' }
            ],
            report: [
                { label: '标题', text: '【冷链异常事件报告】箱号CBHU1234567靠港断电温度异常' },
                { label: '分隔', text: '──────────────────────────────' },
                { label: '基本信息', text: '' },
                { label: '箱号', text: 'CBHU1234567' },
                { label: '货物', text: '冷冻黄鳍金枪鱼，22托，20吨，申报价值¥1,800,000' },
                { label: '温度要求', text: '设定-22°C，允许范围-24°C~-18°C' },
                { label: '分隔', text: '──────────────────────────────' },
                { label: '事件经过', text: '' },
                { label: '08:30', text: '船舶靠泊上海外高桥2期码头，计划第一批卸船' },
                { label: '09:15', text: '调度监测到供风温度开始出现上升趋势，标记持续观察' },
                { label: '09:35', text: '温度升至-19.8°C，联系船代确认卸船进度' },
                { label: '09:50', text: '机组状态显示"待机"，电源未连接，确认断电' },
                { label: '09:52', text: '【关键处置】紧急通知外高桥场站调度，A区12号位插电' },
                { label: '10:05', text: '供风温度-17.2°C，触发高报警，升级通知客服经理' },
                { label: '10:18', text: '场站反馈已通电，机组启动，温度开始下降' },
                { label: '11:45', text: '供风温度恢复至-20.5°C，安排集卡提箱' },
                { label: '分隔', text: '──────────────────────────────' },
                { label: '根因分析', text: '码头卸船作业量大，冷藏箱通电优先级安排不合理，导致堆场人员未能及时为首批卸船的冷藏箱供电。' },
                { label: '改进措施', text: '1. 与码头签订优先通电协议，确保高价值货物卸船后30分钟内通电；2. 建立靠港前预通知机制，提前24小时将重点箱清单发送场站；3. 优化监控报警阈值，将"供电状态"纳入核心预警指标。' },
                { label: '报告人', text: '调度员：XXX  报告时间：2025-06-21 12:30' }
            ]
        }
    },

    case2: {
        id: 'case2',
        title: '公路配送频繁开门',
        shortTitle: '频繁开门',
        icon: '🚚',
        difficulty: 'easy',
        scenario: '公路',
        scenarioType: 'type-road',
        description: '一辆冷藏车在城市多门店配送冰淇淋，配送过程中箱门频繁开关，温度波动明显。需判断是正常配送还是存在操作不规范。',
        fullDescription: '冷藏车（沪A·88888）装载1.5吨冰淇淋，设定温度-24°C。计划配送6家门店，每店停留约20分钟。从上午9点出发至当前，已完成3家门店配送，但温度曲线出现明显波动异常，门磁记录也显示异常开启。',
        duration: 12,
        cargo: '冰淇淋（多品牌混装，约800箱）',
        containerNo: '沪A·88888（冷箱编号：RLC-00234）',
        setPoint: -24,
        alarmHigh: -18,
        alarmLow: -28,
        humidity: 60,
        route: {
            checkpoints: [
                { name: '冷链中心仓', time: '06-21 08:30', x: 50, y: 120, completed: true },
                { name: '门店A：浦东张江', time: '06-21 09:15', x: 150, y: 80, completed: true },
                { name: '门店B：陆家嘴', time: '06-21 10:00', x: 260, y: 60, completed: true },
                { name: '门店C：人民广场', time: '06-21 10:45', x: 340, y: 90, completed: false },
                { name: '门店D：静安寺', time: '06-21 11:30', x: 400, y: 110, completed: false },
                { name: '门店E：徐家汇', time: '06-21 12:15', x: 450, y: 140, completed: false }
            ]
        },
        initialDoorLogs: [
            { time: '06-21 08:20', event: '装货完成，关门封签', type: 'close' },
            { time: '06-21 09:18', event: '门店A开门卸货', type: 'open' },
            { time: '06-21 09:32', event: '门店A卸货完成关门（14分钟）', type: 'close' },
            { time: '06-21 09:48', event: '行驶途中异常开门！', type: 'open' },
            { time: '06-21 09:50', event: '关门（2分钟）', type: 'close' },
            { time: '06-21 10:03', event: '门店B开门卸货', type: 'open' }
        ],
        events: [
            {
                time: 0,
                type: 'info',
                title: '配送进度更新',
                content: '已完成门店A、门店B配送，正在前往门店C（人民广场）。预计到达时间10:45。',
                tempEffect: 0,
                clueId: 'clue1'
            },
            {
                time: 1,
                type: 'info',
                title: '当前温度概览',
                content: '供风温度-22.8°C，回风温度-21.5°C。装货时温度-24.2°C，目前回升约2°C，在正常配送波动范围内。',
                tempEffect: 0,
                clueId: 'clue2'
            },
            {
                time: 2,
                type: 'warning',
                title: '行驶途中门磁异常',
                content: '门磁记录显示09:48-09:50期间箱门被开启，时长约2分钟。此时段车辆处于行驶状态（G1503高速公路）。',
                tempEffect: 1.0,
                clueId: 'clue3',
                suggestActionTime: 2,
                doorLogs: [
                    { event: '行驶途中异常开门（系统检测）', type: 'open' },
                    { event: '行驶途中关门（约2分钟）', type: 'close' }
                ]
            },
            {
                time: 4,
                type: 'warning',
                title: '门店B卸货时间偏长',
                content: '门店B卸货从10:03开始，已持续38分钟还未关门。标准卸货时间建议15-20分钟。',
                tempEffect: 1.5,
                clueId: 'clue4',
                suggestActionTime: 4
            },
            {
                time: 5,
                type: 'warning',
                title: '温度上升趋势明显',
                content: '供风温度已达-20.5°C，较装货时升高3.7°C。回风温度-18.9°C，接近高报警阈值。',
                tempEffect: 1.0,
                clueId: 'clue5'
            },
            {
                time: 6,
                type: 'info',
                title: '门店B关门记录',
                content: '门店B卸货完成，箱门关闭。本次开门时长45分钟，温度-19.8°C。',
                tempEffect: 0,
                clueId: null,
                doorLogs: [
                    { event: '门店B卸货完成关门（共45分钟）', type: 'close' }
                ]
            },
            {
                time: 7,
                type: 'warning',
                title: '第二次行驶中开门',
                content: '车辆离开门店B后行驶约8分钟，门磁再次触发开启信号，持续约3分钟。',
                tempEffect: 1.2,
                clueId: 'clue6',
                suggestActionTime: 7,
                doorLogs: [
                    { event: '行驶途中再次异常开门！', type: 'open' },
                    { event: '行驶途中关门（约3分钟）', type: 'close' }
                ]
            },
            {
                time: 9,
                type: 'danger',
                title: '温度超预警阈值',
                content: '⚠️ 供风温度-17.8°C，已超过-18°C高报警阈值！冰淇淋属于深度冷冻产品，温度回升过快可能导致软化变形。',
                tempEffect: 1.5,
                clueId: 'clue7',
                suggestActionTime: 9
            },
            {
                time: 11,
                type: 'warning',
                title: '司机反馈',
                content: '通过电话联系司机，司机解释开门是因为"检查货有没有倒"和"途中去了趟仓库帮朋友带点货"。',
                tempEffect: 0,
                clueId: 'clue8'
            }
        ],
        clues: [
            {
                id: 'clue1',
                title: '配送进度正常',
                icon: '✅',
                description: '按配送计划已完成2家门店，时间基本符合预期。',
                hint: '配送进度正常不代表操作规范，需结合温度和门磁综合判断。'
            },
            {
                id: 'clue2',
                title: '初始温度良好',
                icon: '🌡️',
                description: '装货温度-24.2°C，符合冰淇淋-22°C以下的储存要求。',
                hint: '良好的起始温度为配送过程提供了温度缓冲，但不代表可以忽视操作规范。'
            },
            {
                id: 'clue3',
                title: '首次行驶中开门',
                icon: '🚪',
                description: '高速行驶途中开门2分钟，正常配送不应该出现这种情况。',
                hint: '行驶中开门是严重违规行为，可能是司机私自带货、偷吃偷拿，或门磁故障误报。'
            },
            {
                id: 'clue4',
                title: '卸货时间超标',
                icon: '⏱️',
                description: '门店B卸货45分钟，远超15-20分钟的标准作业时间。',
                hint: '开门时间每增加10分钟，箱内温度会升高1-2°C，应设定开门时长的KPI考核。'
            },
            {
                id: 'clue5',
                title: '温度接近临界值',
                icon: '📊',
                description: '经过前两次异常后，温度已回升至接近-18°C警戒线。',
                hint: '冰淇淋的玻璃化转变温度约为-18°C，超过此温度冰晶会开始生长，影响口感和品质。'
            },
            {
                id: 'clue6',
                title: '第二次行驶中开门',
                icon: '🔴',
                description: '第二次在行驶途中开门，已经形成模式化违规行为。',
                hint: '多次行驶中开门基本排除"误操作"可能性，需要立即联系司机核实情况并制止。'
            },
            {
                id: 'clue7',
                title: '温度超限报警',
                icon: '🚨',
                description: '温度已超过-18°C阈值，冰淇淋品质安全已亮起红灯。',
                hint: '此时需要：1. 严格禁止再开门；2. 要求司机将机组开至最大冷量；3. 评估是否需要返仓或就近冷库暂存。'
            },
            {
                id: 'clue8',
                title: '司机承认违规',
                icon: '💬',
                description: '司机承认是帮朋友带货，属于严重违规操作，需要记录并处罚。',
                hint: '司机承认的违规内容要做录音或文字记录，作为后续处罚和培训的依据。同时需要对货物进行品质检查。'
            }
        ],
        scoring: {
            clueActionMap: {
                clue1: ['mark_observe'],
                clue2: ['mark_observe'],
                clue3: ['call_driver'],
                clue4: ['mark_observe', 'call_driver'],
                clue5: ['mark_observe'],
                clue6: ['call_driver'],
                clue7: ['escalate', 'call_driver'],
                clue8: ['generate_report']
            },
            idealActions: [
                { action: 'call_driver', eventTime: 2, idealTime: 3, window: [2, 4], weight: 20, desc: '发现首次行驶中开门立即联系司机核实' },
                { action: 'mark_observe', eventTime: 4, idealTime: 4, window: [3, 5], weight: 10, desc: '标记观察门店B超时卸货的影响' },
                { action: 'call_driver', eventTime: 7, idealTime: 7, window: [6, 8], weight: 25, desc: '第二次行驶开门后严厉警告并要求停止' },
                { action: 'escalate', eventTime: 9, idealTime: 10, window: [8, 12], weight: 20, desc: '温度超限后升级汇报，必要时通知客户' },
                { action: 'mark_observe', eventTime: 1, idealTime: 2, window: [0, 3], weight: 5, desc: '初始阶段标记观察配送状态' },
                { action: 'generate_report', eventTime: 11, idealTime: 12, window: [10, 14], weight: 20, desc: '生成违规事件报告并附处罚建议' }
            ],
            forbiddenActions: []
        },
        scripts: {
            callDriver: [
                { label: '开场', text: '老王，我是调度小李，现在跟你确认一下车上的情况。' },
                { label: '询问', text: '刚才系统显示你在高速上有两次开门记录，这是怎么回事？按规定行驶中是绝对不能开冷藏箱门的！' },
                { label: '重要', text: '我跟你说，这一车冰淇淋都是给沃尔玛、永辉这些大客户的，温度要是出了问题，整车货报废，你这个月工资都不够赔的！' },
                { label: '要求', text: '从现在开始，除了到门店正常卸货，其他时间绝对不许再开门。机组温度调到最大，赶紧把温度降下来。' },
                { label: '警告', text: '你刚才说帮朋友带点货？这事儿我已经记录下来了，回去跟车队长一起处理。现在先把配送任务完成好，温度给我盯紧了！' },
                { label: '后续', text: '到门店C之前先给我打个电话，我确认一下温度降到-22°C以下再开门卸货。' }
            ],
            notifyStation: [
                { label: '说明', text: '该案例为公路配送场景，无场站插电操作，参考联系司机话术对违规行为进行纠正。' },
                { label: '补充', text: '如温度持续恶化无法恢复，应就近协调合作冷库进行暂存降温。' }
            ],
            escalate: [
                { label: '开场', text: '张队您好，我是调度小李，有个冷链配送异常需要向您汇报。' },
                { label: '概述', text: '车牌号沪A88888，今天配送冰淇淋路线，司机王师傅在行驶途中两次违规开启冷藏箱门，据他承认是帮朋友带货。' },
                { label: '现状', text: '目前供风温度-17.8°C，已超过-18°C报警阈值，温度最高时曾到-16.5°C。' },
                { label: '风险', text: '【风险】冰淇淋可能已出现表层软化，大客户门店收货时如检测温度不达标，存在整批拒收风险。' },
                { label: '已采取', text: '已采取措施：1. 电话联系司机，严令禁止再次违规开门；2. 要求机组开至最大冷量，快速降温；3. 要求到下一家门店前确认温度达标后方可卸货。' },
                { label: '建议', text: '【建议】1. 安排区域督导前往门店C现场抽检货物品质；2. 司机违规行为按公司制度从重处理（建议扣除当月安全奖+停岗培训）；3. 提前与大客户品控沟通，说明情况争取谅解。' },
                { label: '后续', text: '我会每20分钟跟进一次温度数据，有恶化情况随时向您汇报。' }
            ],
            report: [
                { label: '标题', text: '【冷链异常事件报告】沪A88888司机违规行驶中开门事件' },
                { label: '分隔', text: '──────────────────────────────' },
                { label: '基本信息', text: '' },
                { label: '车辆', text: '沪A·88888 / 冷藏箱RLC-00234 / 司机：王XX' },
                { label: '货物', text: '冰淇淋 800箱 / 约1.5吨 / 覆盖6家连锁超市门店' },
                { label: '温度要求', text: '设定-24°C，高报阈值-18°C' },
                { label: '分隔', text: '──────────────────────────────' },
                { label: '违规事实', text: '' },
                { label: '事件1', text: '09:48-09:50，G1503高速行驶途中，箱门开启约2分钟' },
                { label: '事件2', text: '10:03-10:48，门店B卸货时间45分钟（标准15-20分钟）' },
                { label: '事件3', text: '10:56-10:59，行驶途中，箱门再次开启约3分钟' },
                { label: '司机陈述', text: '司机承认开门原因为：帮朋友顺路携带冷冻食品（不属于公司配送任务）' },
                { label: '分隔', text: '──────────────────────────────' },
                { label: '温度影响', text: '' },
                { label: '起始', text: '装车温度-24.2°C（合格）' },
                { label: '峰值', text: '最高供风温度-16.5°C（超标）' },
                { label: '当前', text: '采取措施后逐步恢复至-21.8°C' },
                { label: '分隔', text: '──────────────────────────────' },
                { label: '处置措施', text: '' },
                { label: '1', text: '09:55调度发现首次异常，电话提醒司机' },
                { label: '2', text: '10:02再次发现违规，严令禁止并做违规记录' },
                { label: '3', text: '10:30温度超限，升级汇报并协调现场抽检' },
                { label: '4', text: '11:00门店C到货前逐箱抽检温度，确认表层软化率约5%，与客户协商降价签收' },
                { label: '分隔', text: '──────────────────────────────' },
                { label: '处理建议', text: '' },
                { label: '司机', text: '扣除当月安全奖金500元；停岗参加冷链操作规范培训3天；本次事件记入个人年度绩效档案。' },
                { label: '制度', text: '修订《冷藏车配送作业规范》，增加行驶中开门的技术防控手段（如门磁与车辆速度联动报警）。' },
                { label: '培训', text: '组织全体冷链司机开展专项警示教育，本案例作为反面典型纳入培训教材。' },
                { label: '报告人', text: '调度员：XXX  审核：XXX  报告时间：2025-06-21' }
            ]
        }
    },

    case3: {
        id: 'case3',
        title: '设备离线但温度稳定',
        shortTitle: '通讯异常',
        icon: '📡',
        difficulty: 'hard',
        scenario: '设备',
        scenarioType: 'type-equipment',
        description: '一台冷藏箱远程监控设备突然离线，但离线前温度数据一直非常稳定。需判断是设备故障、网络信号还是更严重的问题，避免过度反应。',
        fullDescription: '冷藏箱（箱号：MSKU9876543）装载医用疫苗从北京运往成都，设定温度2-8°C。运输途中监控系统突然显示设备离线，此前48小时温度数据稳定在4-5°C。是设备故障、途经隧道信号丢失，还是车辆事故？这是最考验调度判断能力的场景。',
        duration: 10,
        cargo: '二类医用疫苗（需全程2-8°C冷链，附带温度记录仪）',
        containerNo: 'MSKU9876543',
        setPoint: 5,
        alarmHigh: 8,
        alarmLow: 2,
        humidity: 50,
        route: {
            checkpoints: [
                { name: '北京生物医药园', time: '06-19 16:00', x: 80, y: 50, completed: true },
                { name: '石家庄服务区', time: '06-19 20:30', x: 160, y: 80, completed: true },
                { name: '郑州东服务区', time: '06-20 03:00', x: 260, y: 110, completed: true },
                { name: '西安绕城高速', time: '06-20 10:00', x: 360, y: 140, completed: false },
                { name: '成都武侯仓', time: '06-21 18:00', x: 460, y: 170, completed: false }
            ]
        },
        initialDoorLogs: [
            { time: '06-19 15:50', event: '装货完成，关闭箱门并施封', type: 'close' },
            { time: '06-19 20:35', event: '司机例行检查（开门1.5分钟）', type: 'open' },
            { time: '06-19 20:36', event: '确认无异常后关门', type: 'close' },
            { time: '06-20 03:10', event: '郑州加油站短暂开门取资料', type: 'open' },
            { time: '06-20 03:11', event: '关门', type: 'close' }
        ],
        events: [
            {
                time: 0,
                type: 'info',
                title: '运输进度更新',
                content: '车辆已行驶约22小时，当前位置：G5京昆高速西安段。距离目的地成都还有约10小时车程。',
                tempEffect: 0,
                clueId: 'clue1'
            },
            {
                time: 0,
                type: 'info',
                title: '历史温度数据回顾',
                content: '过去48小时供风温度稳定在4.2-5.1°C，回风温度4.5-5.5°C，完全符合2-8°C要求。门磁仅2次短暂开启记录。',
                tempEffect: 0,
                clueId: 'clue2'
            },
            {
                time: 1,
                type: 'warning',
                title: '通讯信号中断',
                content: '⚠️ 监控终端通讯中断，最后一次数据上报时间为10:32:18，温度数据：供风4.8°C/回风5.1°C，机组运行状态正常。',
                tempEffect: 0,
                clueId: 'clue3'
            },
            {
                time: 3,
                type: 'info',
                title: '离线已持续2小时',
                content: '设备仍未恢复通讯。根据GPS轨迹分析，车辆在此期间保持匀速行驶（约85km/h），无急刹或偏离路线记录。',
                tempEffect: 0,
                clueId: 'clue4'
            },
            {
                time: 4,
                type: 'warning',
                title: '经过秦岭隧道群',
                content: '根据路线预判，车辆当前正通过秦岭隧道群（全长约40公里，共136座隧道），部分隧道内移动信号较弱。',
                tempEffect: 0,
                clueId: 'clue5',
                suggestActionTime: 4
            },
            {
                time: 5,
                type: 'info',
                title: '同线路其他车辆状态',
                content: '查询同一路线同时段的另外3台冷藏车，均出现过短暂（5-40分钟）的通讯中断，现已恢复正常。',
                tempEffect: 0,
                clueId: 'clue6'
            },
            {
                time: 6,
                type: 'danger',
                title: '离线时间超预警阈值',
                content: '⚠️ 设备离线已超过5小时，超过公司标准作业流程中"离线4小时必须核实"的要求。',
                tempEffect: 0,
                clueId: 'clue7',
                suggestActionTime: 6
            },
            {
                time: 8,
                type: 'info',
                title: '司机电话接通',
                content: '成功联系到司机李师傅。司机反馈：车辆行驶正常，冷藏机组显示屏显示供风4.9°C，运行灯绿灯常亮。没注意到监控终端的状态。',
                tempEffect: 0,
                clueId: 'clue8'
            },
            {
                time: 9,
                type: 'success',
                title: '通讯恢复正常',
                content: '✅ 设备通讯已恢复！最新数据：供风温度4.7°C，回风温度5.0°C，机组运行正常。已连续稳定运行49小时。',
                tempEffect: 0,
                clueId: null
            }
        ],
        clues: [
            {
                id: 'clue1',
                title: '路线与进度正常',
                icon: '🛣️',
                description: '行驶路线符合规划，速度稳定，预计到达时间无异常。',
                hint: '车辆事故或异常通常会伴随急刹、偏离路线、长时间停车等特征，GPS轨迹是判断车辆状态的重要辅助。'
            },
            {
                id: 'clue2',
                title: '历史温度表现优良',
                icon: '📊',
                description: '48小时温度波动<1°C，无任何报警记录，说明机组状态良好。',
                hint: '长期稳定运行的设备突然出问题的概率较低，优先排查通讯和信号问题。'
            },
            {
                id: 'clue3',
                title: '最后数据一切正常',
                icon: '💾',
                description: '失联前最后上报的数据：供风4.8°C、运行正常、无报警。',
                hint: '如果是机组故障导致温度异常，通常在失联前会有报警或温度趋势变化，不会"瞬间死亡"。'
            },
            {
                id: 'clue4',
                title: 'GPS显示车辆正常行驶',
                icon: '🚛',
                description: '车辆保持85km/h匀速，说明司机正常驾驶，无停车或事故迹象。',
                hint: '即使冷藏监控设备离线，车载GPS（独立系统）仍能提供车辆状态信息，调度应学会交叉验证。'
            },
            {
                id: 'clue5',
                title: '途经信号弱区',
                icon: '🗻',
                description: '秦岭隧道群是知名的通讯盲区，这是信号丢失的合理解释。',
                hint: '调度需要熟悉全国主要物流路线上的信号盲区（山区、隧道、偏远地区），避免不必要的恐慌。'
            },
            {
                id: 'clue6',
                title: '同线路多车同类现象',
                icon: '📶',
                description: '其他车辆也出现过短暂失联，说明是区域信号问题而非单车设备故障。',
                hint: '遇到异常时，横向对比同路线其他车辆是非常高效的排查手段。'
            },
            {
                id: 'clue7',
                title: '超SOP需核实',
                icon: '📋',
                description: '离线超过5小时触发流程红线，此时必须联系司机或服务区核实。',
                hint: 'SOP是底线，但执行时需要结合上下文判断严重程度。本案例中虽超阈值但其他指标均正常，应按流程核实但不必恐慌升级。'
            },
            {
                id: 'clue8',
                title: '司机反馈温度正常',
                icon: '📞',
                description: '司机查看机组面板确认温度正常，通讯恢复后的数据也验证了这一点。',
                hint: '在无法远程确认时，直接联系司机核实机组面板读数是最可靠的"备胎方案"，但需要培训司机如何正确读取温度。'
            }
        ],
        scoring: {
            clueActionMap: {
                clue1: ['mark_observe'],
                clue2: ['mark_observe'],
                clue3: ['mark_observe'],
                clue4: ['mark_observe'],
                clue5: ['mark_observe'],
                clue6: ['mark_observe'],
                clue7: ['call_driver'],
                clue8: ['generate_report']
            },
            idealActions: [
                { action: 'mark_observe', eventTime: 1, idealTime: 2, window: [1, 3], weight: 20, desc: '初期标记观察，不急于行动' },
                { action: 'call_driver', eventTime: 6, idealTime: 6, window: [5, 8], weight: 30, desc: '离线超阈值后联系司机核实' },
                { action: 'mark_observe', eventTime: 8, idealTime: 9, window: [7, 10], weight: 10, desc: '司机确认后继续标记观察' },
                { action: 'generate_report', eventTime: 9, idealTime: 10, window: [8, 12], weight: 20, desc: '通讯恢复后生成事件说明' },
                { action: 'mark_observe', eventTime: 3, idealTime: 4, window: [2, 5], weight: 10, desc: '结合GPS和路线信息冷静分析' }
            ],
            forbiddenActions: [
                { action: 'escalate', penalty: 20, reason: '本案例中温度稳定、GPS正常、同线路多车同类现象，升级客服属于过度反应，会给客户造成不必要的恐慌', desc: '升级客服（过度反应）' }
            ]
        },
        scripts: {
            callDriver: [
                { label: '开场', text: '李师傅您好，我是总部调度小李，打扰您开车了，简单确认几个事。' },
                { label: '询问', text: '我们这边监控系统看不到您车上的实时数据了，大概从10点半开始，您方便的时候帮忙看一下冷藏箱机组面板，现在温度显示多少？' },
                { label: '提醒', text: '不是说您那边有问题啊，就是我们这边监控系统可能信号不太好，您看一下那个绿色运行灯是不是亮着？供风温度大概是多少度就可以。' },
                { label: '确认', text: '好的，供风4.9°C，运行灯亮着是吧？那就好，那就好，机组正常就行。' },
                { label: '补充', text: '您现在是在秦岭那边吧？我们查了其他车也有信号不好的情况，应该是隧道群的问题。您正常开就行。' },
                { label: '注意', text: '等出了隧道信号恢复了，如果方便的话您拍一张机组面板的照片发我们工作群里，我们做个记录就好。麻烦您了！' },
                { label: '安全', text: '路上注意安全，到服务区了再回复就行，不急。有任何异常随时给我们打电话！' }
            ],
            notifyStation: [
                { label: '说明', text: '本案例为公路长途运输场景，无场站插电操作。如需协调，可联系沿途服务区或车辆所属分公司。' },
                { label: '补充', text: '如司机无法接通或温度存疑，可通过高速路网摄像头或服务区协助排查，但本案例不建议过度干预。' }
            ],
            escalate: [
                { label: '警示', text: '【重要提示】本案例中"升级客服"属于过度反应，可能会给客户造成不必要的恐慌，实际操作中不应使用。' },
                { label: '正确做法', text: '正确做法是：标记观察→结合GPS/路线/同线路车辆综合判断→超过SOP阈值后联系司机核实→通讯恢复后记录归档。' },
                { label: '如果升级', text: '只有在以下情况才需要升级：1. 司机电话无法接通超过2小时；2. GPS显示车辆异常（长时间停车/偏离路线）；3. 离线前有温度报警或异常趋势。' }
            ],
            report: [
                { label: '标题', text: '【监控事件记录】MSKU9876543通讯中断事件' },
                { label: '分隔', text: '──────────────────────────────' },
                { label: '基本信息', text: '' },
                { label: '箱号', text: 'MSKU9876543 / 车辆：京A·XXXXX / 司机：李XX' },
                { label: '货物', text: '二类医用疫苗（需2-8°C冷链运输）' },
                { label: '路线', text: '北京生物医药园 → 成都武侯冷链仓' },
                { label: '分隔', text: '──────────────────────────────' },
                { label: '事件经过', text: '' },
                { label: '10:32', text: '监控终端最后一次数据上报：供风4.8°C / 回风5.1°C / 机组正常' },
                { label: '10:35', text: '系统通讯超时告警，调度标记"观察中"' },
                { label: '12:30', text: '离线2小时，GPS确认车辆匀速行驶正常（85km/h）' },
                { label: '12:45', text: '确认车辆正通过秦岭隧道群，同路线其他车辆出现同类现象' },
                { label: '15:30', text: '离线超5小时SOP阈值，按流程联系司机核实' },
                { label: '15:38', text: '司机反馈机组面板显示供风4.9°C，运行正常' },
                { label: '17:42', text: '✅ 通讯恢复，最新数据供风4.7°C，温度连续稳定' },
                { label: '分隔', text: '──────────────────────────────' },
                { label: '根因分析', text: '秦岭隧道群40公里路段移动通讯信号覆盖盲区，属于已知的通讯弱覆盖区域。车载监控终端使用的4G信号在隧道内无法穿透，导致数据上报中断。属于正常信号盲区现象，非设备或操作故障。' },
                { label: '评估结论', text: '1. 疫苗运输全程温度未受影响，连续49小时温度稳定在4.5-5.5°C范围内；2. 调度处置流程符合SOP，未出现过度反应或延误判断；3. 同路线多车数据横向对比方法有效，建议固化为调度操作指引。' },
                { label: '优化建议', text: '1. 在调度界面增加"已知信号盲区路线标注"功能；2. 对疫苗等敏感货物车辆配置备用卫星通讯终端（Iridium）；3. 将"离线处置决策树"纳入新调度员培训必修课。' },
                { label: '货物状态', text: '✅ 温度全程合规，无需客户通知，正常签收。' },
                { label: '报告人', text: '调度员：XXX  报告时间：2025-06-21 18:00' }
            ]
        }
    }
};

const ACTION_META = {
    call_driver: { name: '联系司机', icon: '📞' },
    notify_station: { name: '通知场站插电', icon: '🔌' },
    mark_observe: { name: '标记观察', icon: '👁️' },
    escalate: { name: '升级客服', icon: '⚠️' },
    generate_report: { name: '生成事件说明', icon: '📝' },
    finish: { name: '结束培训', icon: '✅' }
};
