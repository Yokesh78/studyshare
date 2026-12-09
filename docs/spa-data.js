export const SEED_USERS = [
  { id: 3, name: 'Yokesh. P', email: 'yokesh@studyshare.com', role: 'student', department: 'Computer Science and Engineering', register_number: '21CS101' },
  { id: 2, name: 'Thiruvishnu.M', email: 'kumar@studyshare.com', role: 'teacher', department: 'Computer Science and Engineering', register_number: 'FAC1042' },
  { id: 1, name: 'Admin User', email: 'admin@studyshare.com', role: 'admin', department: 'Computer Science and Engineering', register_number: 'ADM2026' }
];

export const DEPARTMENTS = [
  { id: 1, name: 'Computer Science and Engineering', code: 'CSE' },
  { id: 2, name: 'Information Technology', code: 'IT' },
  { id: 3, name: 'Electronics and Communication Engineering', code: 'ECE' },
  { id: 4, name: 'Electrical and Electronics Engineering', code: 'EEE' },
  { id: 5, name: 'Mechanical Engineering', code: 'MECH' },
  { id: 6, name: 'Civil Engineering', code: 'CIVIL' }
];

export const SUBJECTS = [
  { id: 1, name: 'Data Structures and Algorithms', department_id: 1, semester: 3 },
  { id: 2, name: 'Database Management Systems', department_id: 1, semester: 4 },
  { id: 3, name: 'Operating Systems', department_id: 1, semester: 4 },
  { id: 4, name: 'Machine Learning', department_id: 1, semester: 5 },
  { id: 5, name: 'Computer Networks', department_id: 2, semester: 5 },
  { id: 6, name: 'Web Technologies', department_id: 2, semester: 4 }
];

export const SEED_MATERIALS = [
  {
    id: 1,
    title: 'Data Structures Unit 1 - Trees & Graphs Lecture Notes',
    description: 'Comprehensive notes covering Binary Search Trees, AVL Tree rotations (LL, RR, LR, RL), Graph traversals (BFS & DFS), and Dijkstra shortest path algorithm.',
    subject_id: 1,
    file_type: 'pdf',
    file_size_mb: 2.4,
    uploader_name: 'Thiruvishnu.M',
    uploader_role: 'teacher',
    upload_date: '2026-09-12',
    status: 'approved',
    is_verified: true,
    unit: 1,
    download_count: 142,
    avg_rating: 5.0,
    trust: { overall: 96, verification: 30, readability: 20, completeness: 20, feedback: 20 },
    chunks: [
      { page: 1, text: 'A Linked List is a linear data structure where elements called nodes are stored in non-contiguous memory locations. Each node contains a data field and a pointer (reference) to the next node in the sequence. Unlike arrays, linked lists allow O(1) insertion and deletion when the node pointer is known.' },
      { page: 2, text: 'An AVL Tree is a self-balancing Binary Search Tree where the difference between heights of left and right subtrees cannot be more than 1 for all nodes. When an insertion causes imbalance, four rotations restore balance: Left-Left (LL), Right-Right (RR), Left-Right (LR), and Right-Left (RL).' },
      { page: 3, text: 'Breadth-First Search (BFS) explores graph vertices level by level using a Queue data structure, guaranteeing the shortest path in unweighted graphs. Depth-First Search (DFS) uses a Stack or recursion to explore as far as possible along each branch before backtracking.' },
      { page: 4, text: 'Dijkstra algorithm computes the shortest paths from a single source vertex to all other vertices in a weighted graph with non-negative edge weights. Using a min-priority queue, its time complexity is O((V + E) log V).' }
    ]
  },
  {
    id: 2,
    title: 'DBMS Unit 2 - Normalization & SQL Queries Cheatsheet',
    description: 'Step-by-step guide to 1NF, 2NF, 3NF, BCNF, functional dependencies, lossless join decomposition, and complex SQL joins.',
    subject_id: 2,
    file_type: 'pdf',
    file_size_mb: 1.8,
    uploader_name: 'Yokesh. P',
    uploader_role: 'student',
    upload_date: '2026-09-14',
    status: 'approved',
    is_verified: true,
    unit: 2,
    download_count: 98,
    avg_rating: 4.8,
    trust: { overall: 91, verification: 28, readability: 20, completeness: 18, feedback: 19 },
    chunks: [
      { page: 1, text: 'Database normalization is the process of organizing attributes and tables in a relational database to minimize data redundancy and eliminate insertion, update, and deletion anomalies.' },
      { page: 2, text: 'First Normal Form (1NF) requires atomic column values with no repeating groups. Second Normal Form (2NF) removes partial dependencies on a composite primary key. Third Normal Form (3NF) eliminates transitive dependencies.' },
      { page: 3, text: 'Boyce-Codd Normal Form (BCNF) is a stronger version of 3NF where for every non-trivial functional dependency X -> Y, X must be a superkey.' }
    ]
  },
  {
    id: 3,
    title: 'Operating Systems - CPU Scheduling & Deadlocks Slides',
    description: 'Lecture presentation covering FCFS, SJF, Round Robin scheduling, Banker algorithm for deadlock avoidance, and semaphores.',
    subject_id: 3,
    file_type: 'ppt',
    file_size_mb: 3.1,
    uploader_name: 'Thiruvishnu.M',
    uploader_role: 'teacher',
    upload_date: '2026-09-10',
    status: 'approved',
    is_verified: true,
    unit: 2,
    download_count: 85,
    avg_rating: 4.7,
    trust: { overall: 92, verification: 30, readability: 19, completeness: 19, feedback: 18 },
    chunks: [
      { page: 1, text: 'CPU Scheduling determines which ready process is allocated the CPU next. Preemptive algorithms like Round Robin assign a fixed time quantum to ensure fair responsiveness in time-sharing systems.' },
      { page: 2, text: 'A deadlock occurs when a set of processes are blocked because each process holds a resource and waits for another resource held by another process. The four Coffman conditions are Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait.' }
    ]
  },
  {
    id: 4,
    title: 'Machine Learning - Neural Networks & Backpropagation Manual',
    description: 'Detailed derivation of gradient descent, activation functions (ReLU, Sigmoid, Softmax), and backpropagation through multi-layer perceptrons.',
    subject_id: 4,
    file_type: 'pdf',
    file_size_mb: 4.2,
    uploader_name: 'Thiruvishnu.M',
    uploader_role: 'teacher',
    upload_date: '2026-09-18',
    status: 'approved',
    is_verified: true,
    unit: 3,
    download_count: 115,
    avg_rating: 4.9,
    trust: { overall: 95, verification: 30, readability: 20, completeness: 20, feedback: 20 },
    chunks: [
      { page: 1, text: 'Backpropagation is a supervised learning algorithm used to train artificial neural networks by computing the gradient of the loss function with respect to each weight using the chain rule of calculus.' },
      { page: 2, text: 'Gradient Descent iteratively updates model parameters in the opposite direction of the gradient to minimize prediction error. The learning rate controls the step size of each update.' }
    ]
  },
  {
    id: 5,
    title: 'Computer Networks - TCP/IP & Congestion Control Notes',
    description: 'Deep dive into OSI layers, TCP 3-way handshake, sliding window protocol, and AIMD congestion control.',
    subject_id: 5,
    file_type: 'doc',
    file_size_mb: 1.4,
    uploader_name: 'Yokesh. P',
    uploader_role: 'student',
    upload_date: '2026-09-20',
    status: 'approved',
    is_verified: false,
    unit: 4,
    download_count: 64,
    avg_rating: 4.5,
    trust: { overall: 82, verification: 18, readability: 19, completeness: 18, feedback: 18 },
    chunks: [
      { page: 1, text: 'TCP establishes a reliable connection using a three-way handshake: SYN, SYN-ACK, and ACK. It guarantees ordered delivery and error-free byte streams.' },
      { page: 2, text: 'TCP congestion control uses Slow Start, Congestion Avoidance, and Fast Recovery to prevent network collapse by dynamically adjusting the congestion window (cwnd).' }
    ]
  }
];

export const SEED_PYQS = [
  { id: 1, subject_id: 1, title: 'Data Structures & Algorithms — Nov/Dec 2024', year: 2024, term: 'Semester End Exam', uploader: 'Thiruvishnu.M',
    questions: [
      { text: 'Construct an AVL tree for the sequence of keys and explain LR rotation.', unit: 1, topic: 'Trees', marks: 10, repetitions: 4 },
      { text: 'Differentiate between Singly Linked List and Doubly Linked List with memory layout.', unit: 1, topic: 'Linked Lists', marks: 10, repetitions: 5 },
      { text: 'Explain Dijkstra single source shortest path algorithm with time complexity.', unit: 2, topic: 'Graphs', marks: 10, repetitions: 3 },
      { text: 'Explain Merge Sort algorithm and derive its recurrence relation T(n) = 2T(n/2) + O(n).', unit: 3, topic: 'Sorting', marks: 10, repetitions: 5 }
    ]
  },
  { id: 2, subject_id: 1, title: 'Data Structures & Algorithms — Apr/May 2023', year: 2023, term: 'Semester End Exam', uploader: 'Thiruvishnu.M',
    questions: [
      { text: 'Compare Quick Sort and Heap Sort in terms of worst-case and in-place stability.', unit: 3, topic: 'Sorting', marks: 10, repetitions: 4 },
      { text: 'Explain Breadth First Search (BFS) and Depth First Search (DFS) traversals on a graph.', unit: 2, topic: 'Graphs', marks: 10, repetitions: 3 }
    ]
  }
];

export const SEED_DOUBT_CLUSTERS = [
  {
    id: 1, subject_id: 1, unit: 1, topic_name: 'AVL Tree Balancing & Rotations', doubt_count: 3,
    questions: [
      { student: 'Yokesh. P', text: 'When should we use double rotation (LR or RL) instead of single rotation in AVL trees?', date: 'Sep 21' },
      { student: 'Priya Sharma', text: 'How do we calculate the balance factor after an RL rotation?', date: 'Sep 22' }
    ],
    teacher_response: 'Remember that in an LL rotation, the node is inserted into the left subtree of the left child. Double rotations (LR/RL) are required when the insertion happens in the inner subtree (left-right or right-left).',
    teacher_name: 'Thiruvishnu.M'
  },
  {
    id: 2, subject_id: 1, unit: 3, topic_name: 'Time Complexity of QuickSort Worst Case', doubt_count: 2,
    questions: [
      { student: 'Yokesh. P', text: 'How does randomized pivot selection prevent worst-case O(n^2) time in QuickSort?', date: 'Sep 24' }
    ],
    teacher_response: 'When the pivot is already the smallest or largest element (e.g. sorted array), the partition splits into sizes 0 and n-1, leading to O(n^2). Randomized pivot selection makes worst-case splits probabilistically negligible.',
    teacher_name: 'Thiruvishnu.M'
  }
];

export const CONCEPTS = [
  { id: 1, name: 'Recursion & Dynamic Programming', description: 'Foundational computational technique dividing problems into overlapping subproblems.', subjects: ['Data Structures and Algorithms', 'Python Programming', 'Design and Analysis of Algorithms'], connections: ['Tree Traversals', 'Graph Shortest Paths', 'Backtracking'] },
  { id: 2, name: 'Memory Management & Paging', description: 'Hardware and OS mechanism storing and retrieving data from secondary storage for main memory.', subjects: ['Operating Systems', 'Computer Architecture', 'Systems Programming'], connections: ['Virtual Memory', 'Cache Coherence', 'Process Scheduling'] },
  { id: 3, name: 'Relational Schema Normalization', description: 'Database design technique organizing tables to minimize data redundancy and dependency.', subjects: ['Database Management Systems', 'Software Engineering', 'Enterprise Web Development'], connections: ['ACID Transactions', 'Functional Dependencies', 'B-Trees & Indexing'] },
  { id: 4, name: 'Packet Switching & TCP Congestion Control', description: 'Network transport protocol ensuring reliable byte-stream transmission across routing fabrics.', subjects: ['Computer Networks', 'Distributed Systems', 'Cloud Computing'], connections: ['OSI 7-Layer Model', 'Socket API', 'Latency Optimization'] }
];

export const SEED_NOTES = {
  1: [
    { id: 101, page: 1, type: 'explanation', author: 'Yokesh. P', role: 'student', content: 'Remember: Linked list insertion at head is O(1), whereas array insertion at index 0 is O(n).', upvotes: 6, date: 'Sep 14, 2026' },
    { id: 102, page: 2, type: 'explanation', author: 'Thiruvishnu.M', role: 'teacher', content: 'For AVL LR rotation, first perform a Left rotation on the left child, then a Right rotation on the unbalanced root.', upvotes: 11, date: 'Sep 15, 2026' }
  ]
};

export const SEED_RATINGS = {
  1: [
    { user: 'Yokesh. P', score: 5, comment: 'Incredible explanation of AVL trees and balancing. Saved my semester exam!', date: 'Sep 14, 2026' },
    { user: 'Priya Sharma', score: 5, comment: 'Crystal clear diagrams for Dijkstra algorithm.', date: 'Sep 15, 2026' }
  ],
  2: [
    { user: 'Thiruvishnu.M', score: 5, comment: 'Very solid cheat sheet for normalization.', date: 'Sep 16, 2026' }
  ]
};

export const SEED_NOTIFICATIONS = [
  { id: 1, title: 'Welcome to StudyShare 2.0!', message: 'Explore AI Document Assistant, Quiz Generator, and Question Paper Intelligence on RIT curriculum notes.', link: '#/dashboard', read: false, date: 'Today' },
  { id: 2, title: 'Faculty Verification Complete', message: 'Thiruvishnu.M verified "Data Structures Unit 1 - Trees & Graphs Lecture Notes" (Trust Score: 96/100).', link: '#/material/1', read: false, date: 'Yesterday' }
];
